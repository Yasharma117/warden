"""Health is for an uptime check, so it has to fail on what would fail a
visitor, stay green on what would not, and never cost anything to ask."""

from __future__ import annotations

from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from bounded_mandate import llm, web
from bounded_mandate.llm import ModelBudget
from bounded_mandate.sessions import Sessions


@pytest.fixture
def public(monkeypatch, tmp_path):
    kill = tmp_path / "offline.flag"
    monkeypatch.setattr(web, "PUBLIC", True)
    monkeypatch.setattr(llm, "BUDGET", ModelBudget(per_minute=10, per_day=100, kill_switch=kill))
    sessions = Sessions(tmp_path / "sessions", web._new_session)
    monkeypatch.setattr(web, "SESSIONS", sessions)
    return SimpleNamespace(client=TestClient(web.app), kill=kill, sessions=sessions)


def test_health_is_green_and_exercises_a_real_decision(client):
    answer = client.get("/health")

    assert answer.status_code == 200
    body = answer.json()
    assert body["status"] == "ok"
    assert body["checks"]["decision_path"] == {"ok": True, "detail": "ok.in_policy"}
    assert body["checks"]["merchant"]["ok"] is True


def test_asking_leaves_nothing_behind(public):
    public.client.get("/health")
    public.client.get("/health")

    assert public.sessions._live == {}, "an uptime pinger must not fill the visitor registry"
    root = public.sessions.root
    assert (list(root.glob(".health-*")) if root.exists() else []) == []


def test_a_switched_off_model_is_degraded_not_down(public):
    public.kill.touch()

    answer = public.client.get("/health")

    assert answer.status_code == 200
    assert answer.json()["degraded"] is True
    assert "switched the live model off" in answer.json()["checks"]["model"]["detail"]


def test_a_disk_that_cannot_hold_a_ledger_is_a_503(public, monkeypatch, tmp_path):
    not_a_directory = tmp_path / "a-file"
    not_a_directory.write_text("")
    monkeypatch.setattr(web, "SESSIONS", Sessions(not_a_directory, web._new_session))

    answer = public.client.get("/health")

    assert answer.status_code == 503
    assert answer.json()["checks"]["decision_path"]["ok"] is False


def test_a_missing_model_key_is_degraded_not_ok(public, monkeypatch):
    """Found running a keyless public engine: health said the model was fine,
    and the first visitor to type found out otherwise."""
    monkeypatch.delenv("NVIDIA_API_KEY", raising=False)

    body = public.client.get("/health").json()

    assert body["checks"]["model"]["ok"] is False
    assert body["degraded"] is True
    assert "no live model key" in body["checks"]["model"]["detail"]
