# Deploying the engine as a server

One always-on container, one worker, one persistent volume. None of the three is
a preference.

**The public demo no longer needs this.** Since 18 December 2026 it runs in the
visitor's browser, with the engine unmodified inside Pyodide, as a static site on
Vercel: https://warden-rust.vercel.app (source in [`web/`](../web/)). Nothing on
that page calls a payment rail.

This page is about the other way to run Warden: the engine as a server, which is
what the iPhone app talks to. That build went live on Render
(`warden-b8qc.onrender.com`) on 15 September 2026; whether it is still up is not
checked here.

[← back to the README](../README.md)

---

## Why exactly this shape

**One filesystem.** Each visitor's chain is kept intact by an exclusive `flock`
held across processes. That is the fix for two races reproduced in this repo —
eight processes breaking the chain three runs in three, and one basket authorised
up to five times — and it holds on one filesystem only. A second instance with
its own disk would silently bring both races back.

**One worker.** The visitor registry and the model budget live in memory. A
second worker would keep its own of each: a visitor's session would exist in one
and not the other, and every ceiling would count half the traffic. The ledger
supports more than one worker; the app deliberately does not need it yet.

**Always on.** A URL that is asleep when somebody finally clicks it is worse than
no URL. Anything that suspends an idle service is disqualified, not worked around
with a keep-warm ping.

That rules out serverless platforms, edge deploys, and anything that scales
horizontally.

## Where

Checked against each provider's own documentation on **14 September 2026**. Terms
change — check again before relying on this.

| | Stays running | Refuses a second instance with storage | Notes |
|---|---|---|---|
| **Railway** | Sleeping applies only when *Serverless* is enabled on a service | Yes — *"Replicas cannot be used with volumes"* | Hobby is $5/month with $5 of usage included, metered per second; volumes up to 5 GB on Hobby; brief downtime on each redeploy with a volume |
| **Render** | Only *Free* instances spin down, and Free cannot have a disk | Yes — *"You can't scale a service to multiple instances if it has a disk attached"* | Starter is about $7/month (0.5 vCPU, 512 MB) plus $0.25/GB/month of disk — prices from secondary sources on 15 Sep 2026, because Render's own pricing page does not render for fetching. No zero-downtime deploys with a disk |
| **Fly.io** | Yes, with `auto_stop_machines = "off"` | **No** — each new Machine gets its own volume | Cheapest: about $2.02/month for 256 MB, $3.32 for 512 MB, volumes $0.15/GB/month (Fly's own pricing page, 15 Sep 2026). `fly scale count 2` would create two ledgers. Workable only with the discipline never to scale |

**Railway** is the recommendation: the platform itself enforces the constraint
the flock depends on, so nobody can scale the demo into the bug by accident.
Render is equally correct and costs more. Fly works only while nobody touches the
scale.

Sources: [Railway volumes](https://docs.railway.com/volumes/reference),
[Railway serverless](https://docs.railway.com/deployments/serverless),
[Railway pricing](https://railway.com/pricing),
[Railway config as code](https://docs.railway.com/reference/config-as-code),
[Render disks](https://render.com/docs/disks),
[Render free instances](https://render.com/docs/free),
[Fly autostop](https://fly.io/docs/launch/autostop-autostart/).

## Railway, step by step

`railway.json` sets the build and the health check. Volumes and sleeping cannot be
set in config as code, so two steps are in the dashboard.

1. Create a service from this repository. It builds from the `Dockerfile`.
2. **Add a volume mounted at `/data`.** Everything visitors write lives there.
3. **Leave Serverless off.** Confirm it in the service settings.
4. Set the environment variables below.
5. **Settings → Networking → Generate Domain.** Railway does not give a service a
   public URL on its own; without this it stays *Unexposed* and nothing outside
   the project can reach it.
6. Deploy, then open `/health`.

**If the first deploy crashes, read the logs before blaming the platform.** The
container exits 1 on purpose when `BM_MODEL_CALLS_PER_MINUTE` and
`BM_MODEL_CALLS_PER_DAY` are missing — a public endpoint calling a paid API with
no ceiling is somebody else's bill. The log ends with the `RuntimeError` naming
both variables.

| Variable | Set to | Why |
|---|---|---|
| `NVIDIA_API_KEY` | the key | the live agent. Without it, every free-text turn is the offline agent |
| `BM_MODEL_CALLS_PER_MINUTE` | about half the account's per-minute limit | **required** — public mode will not start without it |
| `BM_MODEL_CALLS_PER_DAY` | about half the account's daily allowance | **required** — same |
| `BM_AGENT_TURNS` | `10` (default) | live turns per client address per day. Counted per address, not per visit, so a reset or a cleared cookie does not restore them; people behind one shared address share them |
| `BM_TRUSTED_PROXY_HOPS` | `1` (default) | proxies in front of the app that append `X-Forwarded-For`. Railway's edge is one. `0` ignores the header |
| `BM_SESSION_TTL` | `3600` (default) | seconds idle before a visit is forgotten |
| `BM_SESSION_LIMIT` | `500` (default) | visits held at once; the longest idle is forgotten first |
| `BM_SESSION_DECISIONS` | `300` (default) | decisions one visit's chain may hold before it asks for a reset |
| `BM_PUBLIC_RAIL` | leave unset | set to `1` only to have a visitor's ALLOW create a real test-mode Razorpay order |

The Dockerfile already sets `BM_PUBLIC=1`, `BM_COMMERCE=mock` and every state path
under `/data`. Public mode refuses a live merchant: a Swiggy session is one real
account, and strangers would be building carts on it.

**On the ceilings.** NVIDIA publishes no quota for its hosted endpoints — its
moderators say limits depend on *"model, use-case and the amount of current
overall traffic"*. So the numbers come from the account itself. Whatever they are,
a `429` from the provider trips the budget for a minute, and every visitor gets
the offline agent rather than an error.

## Render, step by step

`render.yaml` is a blueprint: it sets the Dockerfile build, the health check, the
disk at `/data`, one instance, and which variables to ask for.

1. **New → Blueprint**, point it at this repository. Render reads `render.yaml`.
2. It prompts for `NVIDIA_API_KEY`, `BM_MODEL_CALLS_PER_MINUTE` and
   `BM_MODEL_CALLS_PER_DAY`. Nothing deploys without them, by design.
3. **Choose a paid instance type.** The blueprint leaves `plan` unset because
   Render has renamed its instance types before and a wrong literal fails the
   whole blueprint. Free cannot hold a disk and spins down after 15 minutes, so
   it is not an option here.
4. Render gives the service an `onrender.com` URL automatically.

Redeploys briefly take the service down, because a disk rules out Render's
zero-downtime deploys. For a demo that is a few seconds; for anything else it
would need saying out loud.

## Running it

**Kill switch.** From a shell on the service, `touch /data/offline.flag`. From the
next request on, nothing calls the model: free text is answered by the offline
agent, and the badge says the operator switched the live model off. Delete the
file to restore it. No redeploy, no restart.

**Uptime.** UptimeRobot's free plan is enough: 50 monitors, a 5-minute interval,
keyword monitoring, and email alerts — Slack needs a paid plan (checked
15 Sep 2026). Two monitors:

- `/health`, keyword `"status": "ok"`, alert when it is **absent** — that covers
  a 503, a timeout, and a body that quietly stops saying ok.
- optionally `/health`, keyword `"degraded": true`, alert when it is **present** —
  a quieter signal that only the model is down.

Alert on anything other than `200`. It proposes a real basket through `decide()` into a throwaway ledger
on the volume, so a read-only or full disk fails it before it fails a visitor. A
model that is off or rate-limited is `200` with `"degraded": true` — worth a
second, quieter alert. Health never probes the model, because an uptime check
that spends quota defeats the ceilings.

**What a visitor cannot reach.** `/pay`, `/order`, mandate registration,
settlement verification, the Razorpay webhook and the voice routes all return
`404` on the public demo — they create real orders or spend a paid API that no
ceiling covers. `tests/test_public_surface.py` fails if a route is added without
deciding which side it belongs on.

## Before pushing a deploy

Run it locally exactly as the container will, without keys, and look at it:

```bash
env -u NVIDIA_API_KEY BM_PUBLIC=1 BM_COMMERCE=mock \
  BM_MODEL_CALLS_PER_MINUTE=20 BM_MODEL_CALLS_PER_DAY=500 \
  BM_SESSIONS_DIR=/tmp/warden/sessions BM_LEDGER=/tmp/warden/operator.jsonl \
  BM_GRANTS=/tmp/warden/grants.json BM_LISTS=/tmp/warden/lists.json \
  BM_DELIVERY=/tmp/warden/delivery.json BM_KILL_SWITCH=/tmp/warden/offline.flag \
  .venv/bin/uvicorn bounded_mandate.web:app --port 8199 --workers 1
```

Then `/health`, `/`, and `/?scenario=deny`.
