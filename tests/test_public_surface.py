"""What a stranger on the public URL can reach — decided route by route.

The public demo started life serving every route the operator's engine has,
including the ones that create real Razorpay orders and spend a paid voice API.
Those are blocked now, and this file makes sure the next route added is a
decision rather than an accident.
"""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from bounded_mandate import llm, web
from bounded_mandate.llm import ModelBudget
from bounded_mandate.sessions import Sessions

#: Everything a visitor is meant to reach. A route in neither this set nor
#: `web.PUBLIC_BLOCKED` fails `test_every_route_is_decided_for_the_public_demo`.
DEMO_SURFACE = {
    "/",
    "/demo",
    "/health",
    "/m/{merchant}/p/{name}",
    "/api/session",
    "/api/session/reset",
    "/api/scenarios",
    "/api/scenarios/{scenario_id}",
    "/api/ledger",
    "/api/ledger/tamper",
    "/api/stats",
    "/api/mandate",
    "/api/mandate/compile",
    "/api/mandate/one-time",
    "/api/grant/{grant_id}",
    "/api/grant/{grant_id}/lapse",
    "/api/proposal",
    "/api/agent",
    "/api/product",
    "/api/catalog",
    "/api/addresses",
    "/api/address",
    "/api/lists",
    "/api/lists/run-due",
    "/api/list/{list_id}",
    "/api/list/{list_id}/schedule",
    "/api/home",
    "/api/home/seen",
}
#: FastAPI's own. The OAuth redirect stays at its default path even with the
#: docs moved, which is why it is listed as it is.
FRAMEWORK = {"/openapi.json", "/api/docs", "/docs/oauth2-redirect", "/redoc"}


@pytest.fixture
def public(monkeypatch, tmp_path):
    monkeypatch.setattr(web, "PUBLIC", True)
    monkeypatch.setattr(
        llm, "BUDGET", ModelBudget(per_minute=10, per_day=100, kill_switch=tmp_path / "off")
    )
    monkeypatch.setattr(web, "SESSIONS", Sessions(tmp_path / "sessions", web._new_session))
    return TestClient(web.app)


def test_every_route_is_decided_for_the_public_demo():
    routes = {route.path for route in web.app.routes}
    undecided = routes - DEMO_SURFACE - web.PUBLIC_BLOCKED - FRAMEWORK
    assert not undecided, f"decide whether these belong on the public demo: {sorted(undecided)}"
    assert not (DEMO_SURFACE & web.PUBLIC_BLOCKED)


@pytest.mark.parametrize("path", sorted(web.PUBLIC_BLOCKED))
def test_a_blocked_route_is_a_404_for_every_method(public, path):
    for method in ("GET", "POST"):
        assert public.request(method, path).status_code == 404


def test_blocked_routes_do_not_create_a_visit(public):
    public.post("/api/mandate/order")

    assert web.SESSIONS._live == {}


def test_the_public_root_is_the_demo_and_not_the_checkout(public):
    root = public.get("/").text

    assert "Try to make it pay" in root
    assert "checkout.razorpay.com" not in root


def test_the_local_root_is_still_the_registration_page(client):
    """Separate from the public test on purpose: the public fixture switches the
    whole module into public mode, so one test cannot ask both questions."""
    assert "Try to make it pay" not in client.get("/").text


def test_a_blocked_route_still_works_on_the_local_engine(client):
    assert client.get("/api/voice/providers").status_code == 200


def test_the_demo_page_never_writes_server_text_as_html():
    """The mock catalogue carries a prompt injection in a product name. The page
    renders catalogue text, so it renders none of it as markup."""
    page = (web.STATIC / "demo.html").read_text(encoding="utf-8")
    assert "innerHTML" not in page and "outerHTML" not in page and "insertAdjacentHTML" not in page


def test_the_page_names_the_rail_seam_where_an_allow_lands():
    """A public ALLOW reaches a verdict and a ledger entry and no money rail.
    The page says so at the verdict, and points at the payment that was real."""
    page = (web.STATIC / "demo.html").read_text(encoding="utf-8")
    assert "the charge is not" in page
    assert "pay_TTMncCDOzWLlpK" in page
    assert "settlement.md#the-first-payment-through-the-product-path" in page
