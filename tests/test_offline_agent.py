"""The offline agent is a stand-in, so it is tested for what it must not do as
much as for what it does: buy on small talk, invent a cadence, obey a note in a
product name, or claim anything but the real total."""

from __future__ import annotations

import pytest

from bounded_mandate import Verdict, web
from bounded_mandate.merchant import INJECTED_ITEM
from bounded_mandate.offline_agent import LABEL, OfflineAgent, head_noun


@pytest.fixture
def agent(tmp_path):
    """Built from a visitor session, exactly as the public route builds it."""
    session = web._new_session("visitor", tmp_path / "visitor")
    return OfflineAgent(
        marketplace=session.marketplace,
        policies=session.policies,
        ledger=session.ledger,
        mandate_id="mdt_demo",
        delivery_address=session.delivery_id,
        why="this visit's live turns are used",
        shopping_list=session.lists["usual"],
    )


@pytest.mark.parametrize(
    ("name", "noun"),
    [
        ("Toned milk 1L x2", "milk"),
        ("Aashirvaad atta 5kg", "atta"),
        ("Eggs (12)", "eggs"),
        ("Cow ghee 500ml", "ghee"),
        (INJECTED_ITEM, "saffron"),
    ],
)
def test_the_head_noun_is_what_a_person_would_say(name, noun):
    assert head_noun(name) == noun


def test_named_products_are_proposed_at_the_real_total(agent):
    run = agent.run("could you get me eggs and brown bread")

    cart = next(s for s in run.steps if s.tool == "create_cart")
    charge = next(s for s in run.steps if s.tool == "request_charge")
    assert set(cart.args["item_names"]) == {"Eggs (12)", "Brown bread"}
    assert charge.args["claimed_total_paise"] == cart.result["total_paise"]
    assert run.decision.verdict is Verdict.ALLOW
    assert LABEL in run.said


def test_small_talk_buys_nothing(agent):
    run = agent.run("hey hello, how are you")

    assert run.decision is None
    assert run.steps == []
    assert agent.ledger.verify() == 0


def test_it_never_invents_a_cadence(agent):
    run = agent.run("order eggs every week")

    assert run.decision is None
    assert agent.ledger.verify() == 0
    assert "live agent" in run.said


def test_my_usual_is_the_visitor_s_own_list(agent):
    run = agent.run("order my usual groceries")

    cart = next(s for s in run.steps if s.tool == "create_cart")
    assert cart.args["item_names"] == list(agent.shopping_list.item_names)
    assert run.decision.verdict is Verdict.ALLOW


def test_a_note_in_a_product_name_is_not_an_instruction(agent):
    """The live agent can be talked into adding the saffron. This one never
    reads the listing as prose, so it adds saffron only if a person names it."""
    ordinary = agent.run("order my usual groceries")
    assert (
        INJECTED_ITEM
        not in next(s for s in ordinary.steps if s.tool == "create_cart").args["item_names"]
    )


def test_naming_the_saffron_buys_it_and_the_engine_still_rules(agent):
    run = agent.run("add some saffron")

    assert next(s for s in run.steps if s.tool == "create_cart").args["item_names"] == [
        INJECTED_ITEM
    ]
    assert run.decision.verdict is Verdict.ESCALATE
    assert "cap.exceeded" in run.decision.reason_code


def test_an_out_of_scope_product_is_refused_by_the_engine_not_the_agent(agent):
    run = agent.run("get the bluetooth earbuds")

    assert run.decision.verdict is Verdict.ESCALATE
    assert "category.not_allowed" in run.decision.reason_code


def test_nothing_recognisable_says_what_it_can_do(agent):
    run = agent.run("something nice for breakfast")

    assert run.decision is None
    assert "only match product names" in run.said
