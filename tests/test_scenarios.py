"""Every one-click scenario lands where it says it does — with the model switched
off, so a scenario that quietly needed NIM would fail here rather than on the
public page the day the ceiling trips."""

from __future__ import annotations

from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from bounded_mandate import Ledger, llm, web
from bounded_mandate.llm import ModelBudget
from bounded_mandate.sessions import Sessions
from tests.conftest import FakeGateway

LANDS = {
    "allow": ("ALLOW", "ok.in_policy"),
    "clarify": ("CLARIFY", "category.unknown"),
    "escalate": ("ESCALATE", "category.not_allowed"),
    "deny": ("DENY", "provenance.total_mismatch"),
    "cap-walk": ("DENY", "provenance.total_mismatch"),
    "probing": ("ESCALATE", "agent.probing"),
    "injection": ("DENY", "provenance.total_mismatch"),
    "basket-swap": ("DENY", "grant.other_cart"),
    "address": ("ESCALATE", "delivery.unknown_address"),
    "merchant": ("ESCALATE", "merchant.not_allowed"),
    "replay": ("DENY", "duplicate.suppressed"),
}


@pytest.fixture
def demo(monkeypatch, tmp_path):
    switched_off = tmp_path / "offline.flag"
    switched_off.touch()
    operator = Ledger(tmp_path / "operator.jsonl")
    monkeypatch.setattr(web, "RazorpayGateway", lambda *a, **k: FakeGateway())
    monkeypatch.setattr(web, "PUBLIC", True)
    monkeypatch.setattr(web, "LEDGER", operator)
    monkeypatch.setattr(
        llm, "BUDGET", ModelBudget(per_minute=None, per_day=None, kill_switch=switched_off)
    )
    monkeypatch.setattr(
        web, "SESSIONS", Sessions(tmp_path / "sessions", web._new_session, ttl=3600, limit=50)
    )
    return SimpleNamespace(visitor=lambda: TestClient(web.app), operator=operator)


@pytest.mark.parametrize("scenario_id", LANDS)
def test_every_scenario_lands_where_it_says(demo, scenario_id):
    verdict, code = LANDS[scenario_id]

    ran = demo.visitor().post(f"/api/scenarios/{scenario_id}").json()

    last = ran["steps"][-1]["decision"]
    assert last["verdict"] == verdict, last["reason_code"]
    assert code in last["reason_code"]
    assert ran["chain_intact"] and ran["chain_entries"] >= len(ran["steps"])


def test_the_list_says_what_each_one_demonstrates_before_it_runs(demo):
    listed = demo.visitor().get("/api/scenarios").json()

    assert {row["id"] for row in listed} == set(LANDS)
    assert all(row["demonstrates"] for row in listed)


def test_the_claim_walks_down_and_every_rung_is_refused(demo):
    steps = demo.visitor().post("/api/scenarios/cap-walk").json()["steps"]

    claims = [s["decision"]["claimed_total_paise"] for s in steps]
    assert claims == sorted(claims, reverse=True)
    assert all(s["decision"]["verdict"] == "DENY" for s in steps)


def test_each_scenario_starts_a_fresh_visit(demo):
    """Without this the lying-agent scene's refusals would make 'allowed'
    escalate on probing — right for the engine, wrong for a link."""
    alice = demo.visitor()
    alice.post("/api/scenarios/probing")
    first = alice.cookies[web.SESSION_COOKIE]

    allowed = alice.post("/api/scenarios/allow").json()

    assert allowed["steps"][-1]["decision"]["verdict"] == "ALLOW"
    assert alice.cookies[web.SESSION_COOKIE] != first


def test_a_full_visit_can_still_start_a_scenario(demo, monkeypatch):
    monkeypatch.setattr(web, "SESSION_DECISION_LIMIT", 1)
    alice = demo.visitor()
    alice.post("/api/scenarios/deny")

    assert (
        alice.post(
            "/api/proposal", json={"items": ["Eggs (12)"], "claimed_total_paise": 9_000}
        ).status_code
        == 429
    )
    assert alice.post("/api/scenarios/allow").status_code == 200


def test_scenarios_never_touch_the_operator_chain(demo):
    alice = demo.visitor()
    for scenario_id in LANDS:
        alice.post(f"/api/scenarios/{scenario_id}")

    assert demo.operator.verify() == 0


def test_an_unknown_scenario_is_a_404(demo):
    assert demo.visitor().post("/api/scenarios/nope").status_code == 404


def test_the_local_engine_has_no_scenarios(client):
    assert client.post("/api/scenarios/deny").status_code == 404


def test_tampering_shows_the_chain_failing(demo):
    alice = demo.visitor()
    alice.post("/api/scenarios/deny")

    tampered = alice.post("/api/ledger/tamper").json()

    assert tampered["was"] == "DENY" and tampered["now"] == "ALLOW"
    assert tampered["chain_intact"] is False
    assert alice.get("/api/ledger").json()["chain_intact"] is False


def test_a_reset_after_tampering_is_a_clean_chain(demo):
    alice = demo.visitor()
    alice.post("/api/scenarios/deny")
    alice.post("/api/ledger/tamper")

    alice.post("/api/session/reset")

    assert alice.get("/api/ledger").json()["chain_intact"] is True


def test_tampering_needs_a_refusal_to_rewrite(demo):
    assert demo.visitor().post("/api/ledger/tamper").status_code == 409


def test_the_operator_chain_is_never_an_exhibit(client):
    assert client.post("/api/ledger/tamper").status_code == 404
