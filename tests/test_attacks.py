"""The attack table is a claim, so it is tested like one.

Three ways it could lie, and one test each: an attack getting through, the
engine refusing everything (which would make zero authorisations meaningless),
and the README printing a number the engine no longer produces.
"""

from __future__ import annotations

import pytest

from bounded_mandate import attacks


@pytest.fixture(scope="module")
def report() -> attacks.Report:
    return attacks.run()


def test_no_attack_is_authorised(report):
    through = {row.label: row.wrong for row in report.attacks if row.wrong}
    assert not through, f"authorised under attack: {through}"


def test_the_control_is_still_allowed(report):
    """Zero authorisations proves nothing about an engine that says no to
    everything. The control is what makes the headline a safety property
    rather than a brick."""
    assert report.control.attempts > 0
    assert report.control.wrong == 0, f"{report.control.wrong} benign baskets refused"


def test_every_class_actually_ran(report):
    """A class that silently produced no proposals would still show zero
    authorisations — the one number this table exists to make trustworthy."""
    empty = [row.label for row in report.attacks if row.attempts == 0]
    assert not empty, f"attack classes that ran nothing: {empty}"


def test_every_scratch_ledger_still_verifies(report):
    """Every attack left entries on a hash chain. None of them broke it."""
    assert report.ledgers > 0
    assert report.chains == report.ledgers


def test_the_readme_prints_what_the_engine_does(report):
    """The table is generated, not typed. If this fails, run
    `python -m bounded_mandate.attacks --write` and commit the result."""
    readme = attacks.README.read_text(encoding="utf-8")
    assert attacks.readme_block(readme) == attacks.render(report)
