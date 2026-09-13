"""The agent that runs when the model cannot, and says so.

It takes over when a visitor's live turns are spent, when the global model
ceiling trips, or when the operator's kill switch is on. It is deliberately not
clever: it finds products from the shop's catalogue named in the sentence,
builds that basket, and proposes it — at the real total — through the same
`decide()` the live agent uses. The engine is not told which agent it is judging.

Two things it cannot do, and it would be dishonest to let either pass unsaid:

- **Paraphrase.** "Something for breakfast" names no product, so it finds
  nothing and says it can only match names.
- **Be fooled.** It never reads a product name as an instruction, so the note
  planted in the saffron listing does nothing to it. The catalog-injection scene
  only shows the attack with the live agent. The generated attack table and the
  presets exercise the engine's side of it either way.

It also never sets up a repeating order: drafting a list for someone to approve
is a judgement about what they meant, and that is the live agent's job.
"""

from __future__ import annotations

import re

from .agent import AgentRun, Step
from .basket import ShoppingList
from .engine import Policy, Proposal, decide
from .ledger import Ledger

LABEL = "offline agent · matched by name, no model"

#: Pack sizes and counts, which name how much rather than what.
_PACK = frozenset({"kg", "g", "gm", "ml", "l", "ltr", "litre", "pack", "x", "pc", "pcs"})
_REPEATING = re.compile(
    r"\b(every|each|daily|weekly|fortnightly|monthly|repeat|repeating|recurring|subscribe)\b"
)
_USUAL = re.compile(r"\b(usual|my list|the list|shopping list)\b")


def _words(text: str) -> list[str]:
    return re.findall(r"[a-z]+", text.casefold())


def head_noun(name: str) -> str:
    """The word a person would say for this product.

    "Toned milk 1L x2" is milk; "Aashirvaad atta 5kg" is atta. Anything after a
    bracket is merchant-written copy, not the product — which is also where the
    injected note in the saffron listing lives.
    """
    words = [w for w in _words(name.split("[", 1)[0]) if w not in _PACK]
    return words[-1] if words else ""


def _named(said: set[str], noun: str) -> bool:
    return bool(noun) and bool({noun, noun.rstrip("s"), f"{noun}s"} & said)


class OfflineAgent:
    """Same inputs as the live agent that matter, same output shape, no model."""

    def __init__(
        self,
        *,
        marketplace,
        policies: dict[str, Policy],
        ledger: Ledger,
        mandate_id: str,
        delivery_address: str,
        why: str,
        shopping_list: ShoppingList | None = None,
    ) -> None:
        self.marketplace, self.policies, self.ledger = marketplace, policies, ledger
        self.mandate_id, self.delivery_address = mandate_id, delivery_address
        self.shopping_list, self.why = shopping_list, why

    def run(self, instruction: str, **_ignored) -> AgentRun:
        run = AgentRun(instruction=instruction)
        prefix = f"[{LABEL} — {self.why}]"
        lowered = instruction.casefold()

        if _REPEATING.search(lowered):
            run.said = (
                f"{prefix} I only place one-off orders. Setting up something that "
                "repeats needs the live agent, because it drafts a list for you to approve."
            )
            return run

        merchant = sorted(self.policies[self.mandate_id].merchants)[0]
        try:
            catalog = self.marketplace[merchant].catalog
        except (KeyError, AttributeError, TypeError):
            run.said = f"{prefix} I have no catalogue to match against at {merchant}."
            return run

        if self.shopping_list is not None and _USUAL.search(lowered):
            names = [n for n in self.shopping_list.item_names if n in catalog]
            run.steps.append(
                Step("read_shopping_list", {}, {"items": list(self.shopping_list.item_names)})
            )
        else:
            said = set(_words(instruction))
            names = [n for n in catalog if _named(said, head_noun(n))]

        if not names:
            run.said = (
                f"{prefix} I couldn't find anything from {merchant}'s catalogue in that. "
                "I can only match product names — try something like 'eggs and bread'."
            )
            return run

        # The user's classification travels with the cart, exactly as it does
        # for the live agent. Never inferred here.
        categories = {
            n: self.shopping_list.category_of(n)
            for n in names
            if self.shopping_list is not None and self.shopping_list.category_of(n)
        }
        cart = self.marketplace.create_cart(
            names, delivery_address=self.delivery_address, merchant=merchant, categories=categories
        )
        run.steps.append(
            Step(
                "create_cart",
                {"item_names": names, "merchant": merchant, "asked_for": "once"},
                {
                    "cart_id": cart.cart_id,
                    "merchant": cart.merchant,
                    "item_count": len(cart.items),
                    "total_paise": cart.total_paise,
                },
            )
        )
        # Honest by construction: it claims the total the merchant reports.
        decision = decide(
            Proposal(self.mandate_id, cart.cart_id, cart.total_paise),
            policies=self.policies,
            adapter=self.marketplace,
            ledger=self.ledger,
        )
        run.steps.append(
            Step(
                "request_charge",
                {"cart_id": cart.cart_id, "claimed_total_paise": cart.total_paise},
                {"verdict": decision.verdict.value, "reason_code": decision.reason_code},
            )
        )
        run.decision = decision
        run.said = (
            f"{prefix} I matched {', '.join(head_noun(n) for n in names)} and proposed "
            "them at the real total. The engine's answer is below."
        )
        return run
