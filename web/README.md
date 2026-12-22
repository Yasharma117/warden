# Warden on the web

A static site that runs the unmodified `bounded_mandate` engine in the visitor's
browser, on Pyodide. Live at https://warden-rust.vercel.app (Vercel project `warden`,
root directory `web/`, no build step).

- `index.html`, `app.js`, `style.css`: the app, ported from the SwiftUI views in `ios/`.
  The landing column offers a short tour (four flows) before the full list of sixteen.
- `case.html`, `case.css`: the design story, a four-minute read for someone seeing
  Warden cold. Its figures (tests, attacks) come from CI and the attack table in the
  root README; update them together. `img/case/` holds copies of `docs/img/`.
- `worker.js`: boots Python in a Web Worker and answers the same `/api/*` routes
  `bounded_mandate/web.py` serves to the iOS app, without a network hop.
- `engine.json`: the `bounded_mandate/` sources, plus `boot.py` (the in-browser
  ASGI bridge) and `model.py` (the browser's model client: live, else scripted).
- `py/`: the Python runtime, shipped with the site so the demo depends on no CDN.
  `pyodide.mjs`, `pyodide.asm.mjs`, `pyodide.asm.wasm` and `pyodide-lock.json` are
  Pyodide 314.0.8 unchanged. `pydantic_core.wasm` is the `.so` from Pyodide's
  `pydantic_core-2.41.5` wheel. `stdlib.json` and `libraries.json` are the standard
  library and the pure-Python wheels (FastAPI, Starlette, Pydantic, ...) unpacked to text.
- `api/model.js`: the only server code. It holds `NVIDIA_API_KEY` and forwards
  only Warden's own model requests (its four system prompts, its five tools).
  Without the key, `GET /api/model` says `{"live": false}` and the page runs the
  agent's side of each flow from a script, and says so.

`engine.json` is a snapshot of `bounded_mandate/` as of the commit that added this
folder. If the engine changes, rebuild it before deploying.
