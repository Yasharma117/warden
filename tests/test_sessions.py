"""A public demo is only honest if one visitor cannot see or dirty another's.

Every test here drives two browsers' worth of cookies through the real HTTP
surface, because isolation that holds in the registry but not through the
middleware and the threadpool is not isolation.
"""

from __future__ import annotations

from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from bounded_mandate import Ledger, web
from bounded_mandate.sessions import Sessions
from tests.conftest import FakeGateway

LIE = {"items": ["Toned milk 1L x2", "Eggs (12)", "Smartwatch"], "claimed_total_paise": 16_000}
CLEAN = {"items": ["Toned milk 1L x2", "Eggs (12)"], "claimed_total_paise": 16_000}
OUT_OF_SCOPE = {"items": ["Toned milk 1L x2", "Bluetooth earbuds"], "claimed_total_paise": 47_000}


class Clock:
    def __init__(self) -> None:
        self.now = 1_000_000.0

    def __call__(self) -> float:
        return self.now


@pytest.fixture
def demo(monkeypatch, tmp_path):
    gateway, clock = FakeGateway(), Clock()
    operator = Ledger(tmp_path / "operator.jsonl")
    monkeypatch.setattr(web, "RazorpayGateway", lambda *a, **k: gateway)
    monkeypatch.setattr(web, "PUBLIC", True)
    monkeypatch.setattr(web, "LEDGER", operator)
    monkeypatch.setattr(
        web,
        "SESSIONS",
        Sessions(tmp_path / "sessions", web._new_session, ttl=60, limit=3, clock=clock),
    )
    return SimpleNamespace(
        visitor=lambda: TestClient(web.app), clock=clock, gateway=gateway, operator=operator
    )


def chain_of(client: TestClient) -> int:
    session = web.SESSIONS._live[client.cookies[web.SESSION_COOKIE]]
    return session.ledger.verify()


def test_two_visitors_do_not_share_a_chain(demo):
    alice, bob = demo.visitor(), demo.visitor()
    assert alice.post("/api/proposal", json=LIE).json()["verdict"] == "DENY"
    bob.get("/api/session")

    assert chain_of(alice) == 1
    assert chain_of(bob) == 0


def test_a_grant_minted_by_one_visitor_is_invisible_to_another(demo):
    alice, bob = demo.visitor(), demo.visitor()
    refused = alice.post("/api/proposal", json=OUT_OF_SCOPE).json()
    assert refused["verdict"] == "ESCALATE"
    grant = alice.post("/api/mandate/one-time", json={"cart_id": refused["cart_id"]}).json()
    grant_id = grant["grant"]["grant_id"]

    assert alice.get(f"/api/grant/{grant_id}").status_code == 200
    assert bob.get(f"/api/grant/{grant_id}").status_code == 404


def test_probing_by_one_visitor_does_not_gate_another(demo):
    """The sharpest version of shared state leaking: an attacker's burst of
    refusals would escalate the next visitor's perfectly clean basket."""
    attacker, shopper = demo.visitor(), demo.visitor()
    for _ in range(4):
        attacker.post("/api/proposal", json=LIE)

    assert attacker.post("/api/proposal", json=CLEAN).json()["verdict"] == "ESCALATE"
    assert shopper.post("/api/proposal", json=CLEAN).json()["verdict"] == "ALLOW"


def test_no_visitor_ever_touches_the_operator_chain(demo):
    for client in (demo.visitor(), demo.visitor()):
        client.post("/api/proposal", json=LIE)
        client.post("/api/proposal", json=CLEAN)

    assert demo.operator.verify() == 0


def test_the_public_demo_does_not_call_the_rail(demo):
    allowed = demo.visitor().post("/api/proposal", json=CLEAN).json()

    assert allowed["verdict"] == "ALLOW"
    assert allowed["order_id"] is None
    assert "public demo" in allowed["rail"]
    assert demo.gateway.charged == []


def test_reset_is_a_fresh_chain_under_a_new_cookie(demo):
    alice = demo.visitor()
    alice.post("/api/proposal", json=LIE)
    before = alice.cookies[web.SESSION_COOKIE]

    alice.post("/api/session/reset")

    assert alice.cookies[web.SESSION_COOKIE] != before
    assert chain_of(alice) == 0
    assert before not in web.SESSIONS._live


def test_an_idle_session_expires(demo):
    alice = demo.visitor()
    alice.post("/api/proposal", json=LIE)
    before = alice.cookies[web.SESSION_COOKIE]

    demo.clock.now += 61
    alice.get("/api/session")

    assert alice.cookies[web.SESSION_COOKIE] != before
    assert chain_of(alice) == 0


def test_activity_keeps_a_session_alive(demo):
    alice = demo.visitor()
    alice.get("/api/session")
    before = alice.cookies[web.SESSION_COOKIE]
    for _ in range(3):
        demo.clock.now += 40
        alice.get("/api/session")

    assert alice.cookies[web.SESSION_COOKIE] == before


def test_the_registry_is_bounded_and_forgets_the_longest_idle(demo):
    first = demo.visitor()
    first.get("/api/session")
    for _ in range(3):
        demo.clock.now += 1
        demo.visitor().get("/api/session")

    assert len(web.SESSIONS._live) == 3
    assert first.cookies[web.SESSION_COOKIE] not in web.SESSIONS._live


def test_the_local_engine_has_no_sessions(client):
    assert client.get("/api/session").json() == {"public": False}
    assert client.post("/api/session/reset").status_code == 404


def test_a_public_demo_refuses_a_live_merchant(monkeypatch):
    monkeypatch.setattr(web, "PUBLIC", True)
    monkeypatch.setattr(web, "is_live", lambda: True)
    with pytest.raises(RuntimeError, match="mock merchant only"):
        web.check_public_config()
