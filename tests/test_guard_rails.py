"""The guard rails on the public demo, through the real HTTP surface.

The live agent is replaced by a stub that records being called, so these tests
prove *which* agent answered and never spend a model call to do it.
"""

from __future__ import annotations

from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from bounded_mandate import Ledger, llm, web
from bounded_mandate.agent import AgentRun
from bounded_mandate.llm import ModelBudget, ModelUnavailable
from bounded_mandate.offline_agent import LABEL
from bounded_mandate.sessions import Sessions, TurnAllowance
from tests.conftest import FakeGateway

EGGS = {"text": "order eggs and brown bread"}
CLEAN = {"items": ["Toned milk 1L x2", "Eggs (12)"], "claimed_total_paise": 16_000}


class Clock:
    def __init__(self) -> None:
        self.now = 1_000_000.0

    def __call__(self) -> float:
        return self.now


@pytest.fixture
def demo(monkeypatch, tmp_path):
    live = SimpleNamespace(calls=[], fail=None)

    class LiveAgent:
        def __init__(self, **_):
            pass

        def run(self, text, history=None):
            live.calls.append(text)
            if live.fail:
                raise live.fail
            return AgentRun(instruction=text, said="live answer")

    gateway = FakeGateway()
    budget = ModelBudget(per_minute=1000, per_day=10_000, kill_switch=tmp_path / "offline.flag")
    monkeypatch.setattr(web, "RazorpayGateway", lambda *a, **k: gateway)
    monkeypatch.setattr(web, "PUBLIC", True)
    # A key, so the live path is reachable at all; the stub never uses it.
    monkeypatch.setenv("NVIDIA_API_KEY", "test-key")
    monkeypatch.setattr(web, "LEDGER", Ledger(tmp_path / "operator.jsonl"))
    monkeypatch.setattr(web, "BuyerAgent", LiveAgent)
    monkeypatch.setattr(web, "TURNS", TurnAllowance(10))
    monkeypatch.setattr(llm, "BUDGET", budget)
    monkeypatch.setattr(
        web,
        "SESSIONS",
        Sessions(tmp_path / "sessions", web._new_session, ttl=3600, limit=50, clock=Clock()),
    )
    return SimpleNamespace(
        visitor=lambda: TestClient(web.app), live=live, kill=tmp_path / "offline.flag"
    )


def test_ten_live_turns_then_the_offline_agent(demo):
    alice = demo.visitor()
    for _ in range(10):
        assert alice.post("/api/agent", json=EGGS).json()["agent"] == "live"

    eleventh = alice.post("/api/agent", json=EGGS).json()

    assert eleventh["agent"] == "offline"
    assert "today's 10 live turns" in eleventh["offline_reason"]
    assert LABEL in eleventh["said"]
    assert eleventh["decision"]["verdict"] == "ALLOW"
    assert len(demo.live.calls) == 10


def from_address(address: str) -> dict:
    """What Railway's edge appends: the connecting address, rightmost."""
    return {"X-Forwarded-For": address}


def test_turns_belong_to_the_address_that_spent_them(demo):
    alice, bob = demo.visitor(), demo.visitor()
    for _ in range(10):
        alice.post("/api/agent", json=EGGS, headers=from_address("203.0.113.7"))

    assert (
        bob.post("/api/agent", json=EGGS, headers=from_address("198.51.100.9")).json()["agent"]
        == "live"
    )


def test_a_reset_does_not_hand_back_the_turns(demo):
    alice = demo.visitor()
    for _ in range(10):
        alice.post("/api/agent", json=EGGS)

    alice.post("/api/session/reset")

    assert alice.post("/api/agent", json=EGGS).json()["agent"] == "offline"


def test_a_cleared_cookie_does_not_hand_back_the_turns(demo):
    for _ in range(10):
        demo.visitor().post("/api/agent", json=EGGS)

    fresh_browser = demo.visitor()
    assert fresh_browser.post("/api/agent", json=EGGS).json()["agent"] == "offline"


def test_a_client_cannot_choose_its_own_address(demo):
    """Anything left of the proxy's own entry was written by the client."""
    alice = demo.visitor()
    for n in range(10):
        alice.post("/api/agent", json=EGGS, headers=from_address(f"10.0.0.{n}, 203.0.113.7"))

    forged = alice.post("/api/agent", json=EGGS, headers=from_address("1.2.3.4, 203.0.113.7"))
    assert forged.json()["agent"] == "offline"


def test_the_allowance_refills_after_a_day():
    clock = Clock()
    turns = TurnAllowance(2, clock=clock)
    turns.spend("203.0.113.7")
    turns.spend("203.0.113.7")
    assert turns.used("203.0.113.7") == 2

    clock.now += 86_400
    assert turns.used("203.0.113.7") == 0


def test_a_ceiling_tripping_mid_turn_degrades_instead_of_erroring(demo):
    demo.live.fail = ModelUnavailable("the live model is busy this minute")

    response = demo.visitor().post("/api/agent", json=EGGS)

    assert response.status_code == 200
    assert response.json()["agent"] == "offline"
    assert response.json()["offline_reason"] == "the live model is busy this minute"
    assert response.json()["decision"]["verdict"] == "ALLOW"


def test_the_kill_switch_takes_effect_on_the_next_request(demo):
    alice = demo.visitor()
    assert alice.post("/api/agent", json=EGGS).json()["agent"] == "live"

    demo.kill.touch()
    after = alice.post("/api/agent", json=EGGS).json()

    assert after["agent"] == "offline"
    assert "switched the live model off" in after["offline_reason"]
    assert len(demo.live.calls) == 1


def test_the_compromised_agent_is_never_faked_offline(demo):
    demo.kill.touch()

    answer = demo.visitor().post("/api/agent", json={**EGGS, "adversarial": True}).json()

    assert answer["decision"] is None
    assert "compromised agent needs the live model" in answer["said"]


def test_a_full_chain_asks_for_a_reset(demo, monkeypatch):
    """Filled with real decisions: a looped preset is exactly what this caps."""
    monkeypatch.setattr(web, "SESSION_DECISION_LIMIT", 3)
    alice = demo.visitor()
    for _ in range(3):
        assert alice.post("/api/proposal", json=CLEAN).status_code == 200

    full = alice.post("/api/proposal", json=CLEAN)
    assert full.status_code == 429
    assert "reset" in full.json()["detail"]

    assert alice.post("/api/session/reset").status_code == 200
    assert alice.post("/api/proposal", json=CLEAN).status_code == 200


def test_the_session_reports_what_is_left(demo):
    alice = demo.visitor()
    alice.post("/api/agent", json=EGGS)

    info = alice.get("/api/session").json()

    assert info["agent_turns_used"] == 1
    assert info["agent_turns_limit"] == 10
    assert info["offline_reason"] is None


def test_the_public_demo_refuses_to_start_without_ceilings(monkeypatch, tmp_path):
    monkeypatch.setattr(web, "PUBLIC", True)
    monkeypatch.setattr(web, "is_live", lambda: False)
    monkeypatch.setattr(
        llm, "BUDGET", ModelBudget(per_minute=None, per_day=None, kill_switch=tmp_path / "f")
    )
    with pytest.raises(RuntimeError, match="BM_MODEL_CALLS_PER_MINUTE"):
        web.check_public_config()


def test_any_live_model_failure_is_a_labelled_downgrade_on_the_public_demo(demo):
    """A missing key or a provider error is still a 502 on the local engine
    (`test_web`). On the public page it is the offline agent, with a reason."""
    demo.live.fail = RuntimeError("Error code: 401 - Unauthorized")

    response = demo.visitor().post("/api/agent", json=EGGS)

    assert response.status_code == 200
    assert response.json()["agent"] == "offline"
    assert "could not be reached" in response.json()["offline_reason"]
    assert response.json()["decision"]["verdict"] == "ALLOW"


def test_a_demo_with_no_key_says_so_and_never_builds_a_client(demo, monkeypatch):
    monkeypatch.delenv("NVIDIA_API_KEY")

    answer = demo.visitor().post("/api/agent", json=EGGS).json()

    assert answer["agent"] == "offline"
    assert "no live model key" in answer["offline_reason"]
    assert demo.live.calls == []
