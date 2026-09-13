"""Workers for the cross-process tests, kept out of the test module on purpose.

`spawn` — the default on macOS — pickles a target by reference and re-imports
its module in every child. Importing `test_stress` would import `web`, which
reads state files from the working directory at import time, eight times over,
in processes nobody is watching. This module imports the ledger and the engine
and nothing that touches disk until it is asked to.

Every worker sleeps until a shared wall-clock start. A spawned child spends a
good part of a second importing; without the rendezvous they finish one after
another and never actually overlap, and a race test that cannot race proves
nothing.
"""

from __future__ import annotations

import time
from datetime import UTC, datetime

from bounded_mandate import Cart, CartItem, Ledger, MandateStatus, Policy, Proposal, decide
from bounded_mandate.categories import with_fees
from bounded_mandate.merchant import MockMerchant

RACE_CART = Cart(
    "instamart_cart_race", "instamart", (CartItem("Atta", 27_500, "groceries"),), "home"
)
RACE_RULE = Policy(
    mandate_id="mdt_race",
    per_txn_max_paise=200_000,
    merchants=frozenset({"instamart"}),
    categories=with_fees({"groceries"}),
    delivery_addresses=frozenset({"home"}),
    max_charges_per_window=1,
    window_days=4,
    status=MandateStatus.ACTIVE,
)


def _wait(start_at: float) -> None:
    time.sleep(max(0.0, start_at - time.time()))


def append_many(path: str, who: int, count: int, start_at: float) -> None:
    ledger = Ledger(path)
    _wait(start_at)
    for i in range(count):
        ledger.append({"who": who, "i": i})


def decide_once(path: str, start_at: float) -> str:
    shop = MockMerchant()
    shop.hold(RACE_CART)
    ledger = Ledger(path)
    _wait(start_at)
    return decide(
        Proposal(RACE_RULE.mandate_id, RACE_CART.cart_id, RACE_CART.total_paise),
        policies={RACE_RULE.mandate_id: RACE_RULE},
        adapter=shop,
        ledger=ledger,
        now=datetime(2026, 9, 14, 12, 0, tzinfo=UTC),
    ).verdict.value
