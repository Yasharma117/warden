"""One visitor's engine, and the registry that expires them.

The public surface gives every visitor their own rule, ledger, lists and grants.
The attack one visitor runs cannot leave the chain dirty for the next, a grant
minted by one is not visible to another, and the chain a visitor verifies is
the one their own clicks wrote — which is the only version of the
tamper-evidence claim a shared demo could not quietly break.

The local engine the iOS app talks to keeps using `web`'s module state. Nothing
here is involved unless `BM_PUBLIC=1`.

ponytail: in memory, one worker. The registry is a dict and dies with the
process, which is the accepted price of sessions being disposable by design —
an hour idle and they are gone anyway. Sharing the registry is what a second
worker would need, and the ledger already supports that; the traffic does not.
"""

from __future__ import annotations

import secrets
import shutil
import threading
import time
from collections import deque
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from .engine import Policy
from .ledger import Ledger


@dataclass
class Session:
    """Everything a visitor can change, and nothing they cannot."""

    session_id: str
    root: Path
    ledger: Ledger
    policies: dict[str, Policy]
    lists: dict[str, Any]
    marketplace: Any
    delivery_id: str
    grants: dict[str, Any] = field(default_factory=dict)
    customer: str | None = None
    created: float = 0.0
    touched: float = 0.0
    #: A visitor's state is never written to the operator's files. `None` is
    #: what the persistence helpers read as "keep it in memory".
    grants_path: None = None
    lists_path: None = None
    delivery_path: None = None


class Sessions:
    """Visitors, keyed by an unguessable id, expiring when idle and bounded in
    number. Every method is safe to call from the event loop and from the
    threadpool at once."""

    def __init__(
        self,
        root: Path,
        build: Callable[[str, Path], Session],
        *,
        ttl: float = 3600.0,
        limit: int = 500,
        clock: Callable[[], float] = time.time,
    ) -> None:
        self.root, self._build, self.ttl, self.limit, self._clock = root, build, ttl, limit, clock
        self._live: dict[str, Session] = {}
        self._lock = threading.Lock()

    def get(self, session_id: str | None) -> Session:
        """The visitor's live session, or a fresh one if theirs is gone."""
        with self._lock:
            now = self._clock()
            self._sweep(now)
            session = self._live.get(session_id) if session_id else None
            if session is None:
                session = self._fresh(now)
            session.touched = now
            return session

    def reset(self, session_id: str | None) -> Session:
        """Throw a visitor's world away and hand them a new one, under a new id."""
        with self._lock:
            if session_id:
                self._drop(session_id)
            return self._fresh(self._clock())

    def expires_in(self, session: Session) -> float:
        return max(0.0, session.touched + self.ttl - self._clock())

    # --- under the lock -----------------------------------------------------

    def _fresh(self, now: float) -> Session:
        while len(self._live) >= self.limit:
            # Evict the longest idle rather than refusing the newcomer: a demo
            # that turns people away under load is worse than one that forgets
            # somebody who left.
            self._drop(min(self._live.values(), key=lambda s: s.touched).session_id)
        session_id = secrets.token_urlsafe(18)
        session = self._build(session_id, self.root / session_id)
        session.created = session.touched = now
        self._live[session_id] = session
        return session

    def _sweep(self, now: float) -> None:
        # ponytail: a full scan per request. Nothing at the session limit is
        # slow enough to matter; a heap on `touched` is the upgrade if it is.
        for session_id in [s.session_id for s in self._live.values() if now - s.touched > self.ttl]:
            self._drop(session_id)

    def _drop(self, session_id: str) -> None:
        session = self._live.pop(session_id, None)
        if session is not None:
            shutil.rmtree(session.root, ignore_errors=True)


class TurnAllowance:
    """Live-model turns per client address per day — deliberately not per visit.

    Counted per visit, a reset or a cleared cookie handed back a fresh ten, and
    the only thing between one bored visitor and the day's whole model budget
    was the global ceiling. That ceiling protects the provider bill, not the
    demo: spend it, and every visitor gets the offline agent until tomorrow.

    Shared networks share an allowance. An office behind one address gets ten
    turns between everyone in it, and nobody gets to farm the day. That is the
    trade, made on purpose.

    ponytail: in memory, one worker, pruned on write. Many distinct addresses
    in a day grow the dict until their entries age out.
    """

    def __init__(
        self, per_day: int, *, window: float = 86_400.0, clock: Callable[[], float] = time.time
    ) -> None:
        self.per_day, self._window, self._clock = per_day, window, clock
        self._spent: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def used(self, address: str) -> int:
        with self._lock:
            return len(self._prune(address, self._clock()))

    def spend(self, address: str) -> None:
        with self._lock:
            now = self._clock()
            self._prune(address, now).append(now)
            for stale in [a for a, turns in self._spent.items() if not turns]:
                del self._spent[stale]

    def _prune(self, address: str, now: float) -> deque[float]:
        turns = self._spent.setdefault(address, deque())
        while turns and now - turns[0] >= self._window:
            turns.popleft()
        return turns
