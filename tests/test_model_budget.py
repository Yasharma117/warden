"""The ceiling on model calls, in isolation: every way the live model can be
put off-limits, and the one way it must not be — being unlimited by accident
where no ceiling was ever configured."""

from __future__ import annotations

from types import SimpleNamespace

import pytest

from bounded_mandate import llm
from bounded_mandate.llm import ModelBudget, ModelUnavailable


class Clock:
    def __init__(self) -> None:
        self.now = 1_000_000.0

    def __call__(self) -> float:
        return self.now


def budget(tmp_path, **limits) -> tuple[ModelBudget, Clock]:
    clock = Clock()
    limits = {"per_minute": None, "per_day": None, **limits}
    return ModelBudget(kill_switch=tmp_path / "offline.flag", clock=clock, **limits), clock


def test_unset_limits_mean_unlimited(tmp_path):
    b, _ = budget(tmp_path)
    for _ in range(1000):
        b.spend()
    assert not b.limited and b.unavailable() is None


def test_the_minute_ceiling_refuses_then_recovers(tmp_path):
    b, clock = budget(tmp_path, per_minute=3, per_day=100)
    for _ in range(3):
        b.spend()
    with pytest.raises(ModelUnavailable, match="busy this minute"):
        b.spend()

    clock.now += 60
    b.spend()


def test_the_day_ceiling_holds_until_the_next_day(tmp_path):
    b, clock = budget(tmp_path, per_minute=100, per_day=2)
    b.spend()
    clock.now += 61
    b.spend()
    clock.now += 61
    with pytest.raises(ModelUnavailable, match="today's allowance"):
        b.spend()

    clock.now += 86_400
    b.spend()


def test_the_kill_switch_is_a_file_so_it_needs_no_redeploy(tmp_path):
    b, _ = budget(tmp_path)
    (tmp_path / "offline.flag").touch()
    assert "switched the live model off" in b.unavailable()
    with pytest.raises(ModelUnavailable):
        b.spend()

    (tmp_path / "offline.flag").unlink()
    b.spend()


def test_a_trip_stops_every_call_for_its_duration(tmp_path):
    b, clock = budget(tmp_path)
    b.trip(60, "the model provider is rate-limiting this account")
    with pytest.raises(ModelUnavailable, match="rate-limiting"):
        b.spend()

    clock.now += 60
    b.spend()


def test_a_429_from_the_provider_trips_the_budget(monkeypatch, tmp_path):
    b, _ = budget(tmp_path)
    monkeypatch.setattr(llm, "BUDGET", b)

    class RateLimited(Exception):
        status_code = 429

    def create(**_):
        raise RateLimited("too many requests")

    client = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=create)))
    with pytest.raises(ModelUnavailable, match="rate-limiting"):
        llm.call_model(client, model="m", messages=[])
    assert b.unavailable() is not None, "a 429 must stop the next caller too"


def test_every_attempt_is_counted_retries_included(monkeypatch, tmp_path):
    """NIM drops requests with a 404 that `call_model` retries. Each retry is a
    real request against the quota, so each one spends."""
    b, _ = budget(tmp_path, per_minute=2, per_day=100)
    monkeypatch.setattr(llm, "BUDGET", b)
    monkeypatch.setattr(llm.time, "sleep", lambda _s: None)

    class Dropped(Exception):
        status_code = 404

    def create(**_):
        raise Dropped("function not found")

    client = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=create)))
    with pytest.raises(ModelUnavailable, match="busy this minute"):
        llm.call_model(client, model="m", messages=[])
