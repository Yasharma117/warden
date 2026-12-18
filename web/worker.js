// The engine's side of the tab: Python, the unmodified `bounded_mandate` package,
// and a function that answers the same routes the iOS app calls.
const V = new URL('py/', self.location.href).href; // the runtime ships with the site
const TOTAL = 27249155; // bytes, for an honest progress bar
let got = 0, request;
const tick = pct => postMessage({ progress: pct });

async function pull(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} for ${url}`);
  const out = [], reader = r.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    out.push(value); got += value.length; tick(Math.min(88, Math.round(got / TOTAL * 88)));
  }
  return new Uint8Array(await new Blob(out).arrayBuffer());
}

// Python imports its standard library from one zip. It travels as source text and
// is zipped here, uncompressed.
function zip(files) {
  const table = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
  const crc = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = table[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const enc = new TextEncoder(), parts = [], index = []; let at = 0, count = 0, indexSize = 0;
  const head = (size, fill) => { const v = new DataView(new ArrayBuffer(size)); fill(v); return new Uint8Array(v.buffer); };
  for (const [name, text] of Object.entries(files)) {
    const n = enc.encode(name), b = enc.encode(text), sum = crc(b), start = at;
    const common = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 8, 33, true); v.setUint32(o + 10, sum, true); v.setUint32(o + 14, b.length, true); v.setUint32(o + 18, b.length, true); v.setUint16(o + 22, n.length, true); };
    parts.push(head(30, v => { v.setUint32(0, 0x04034b50, true); common(v, 4); }), n, b); at += 30 + n.length + b.length;
    index.push(head(46, v => { v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); common(v, 6); v.setUint32(42, start, true); }), n); indexSize += 46 + n.length; count++;
  }
  const end = head(22, v => { v.setUint32(0, 0x06054b50, true); v.setUint16(8, count, true); v.setUint16(10, count, true); v.setUint32(12, indexSize, true); v.setUint32(16, at, true); });
  return new Blob([...parts, ...index, end]);
}

async function live() {
  // Only a deploy that holds a model key answers here. Everywhere else the
  // guided flows are scripted, and the page says so.
  try {
    const r = await fetch('api/model');
    if (!r.ok) return false;
    return (await r.json()).live === true;
  } catch { return false; }
}

const boot = (async () => {
  const [{ loadPyodide }, lib, std, compiled, files, isLive] = await Promise.all([
    import(V + 'pyodide.mjs'),
    pull(V + 'libraries.json').then(b => JSON.parse(new TextDecoder().decode(b))),
    pull(V + 'stdlib.json').then(b => JSON.parse(new TextDecoder().decode(b))),
    pull(V + 'pydantic_core.wasm'),
    fetch('engine.json').then(r => r.json()),
    live(),
    pull(V + 'pyodide.asm.wasm'), // warms the cache, so the bar is honest
  ]);
  const py = await loadPyodide({ indexURL: V, stdLibURL: URL.createObjectURL(zip(std)) });
  tick(92);
  const site = py.runPython('import site; site.getsitepackages()[0]') + '/';
  const write = (path, data) => { py.FS.mkdirTree(path.slice(0, path.lastIndexOf('/'))); py.FS.writeFile(path, data); };
  for (const [name, text] of Object.entries(lib.files)) write(site + name, text);
  write(site + lib.compiled, compiled);
  for (const [name, text] of Object.entries(files)) write('/app/' + name, text);
  tick(95);
  py.runPython('import sys; sys.path.insert(0, "/app")\nimport boot, model');
  if (isLive) {
    // The agent loop is synchronous Python, so the call has to block. This is a
    // worker, where a synchronous request holds up nobody.
    py.globals.get('model').live_call = text => {
      const x = new XMLHttpRequest();
      x.open('POST', 'api/model', false);
      x.setRequestHeader('content-type', 'application/json');
      try { x.send(text); return x.status === 200 ? x.responseText : '{"ok":false}'; } catch { return '{"ok":false}'; }
    };
  }
  request = py.runPython('boot.request');
  postMessage({ ready: true, live: isLive });
})().catch(e => postMessage({ failed: String(e && e.message || e).slice(-300) }));

let queue = boot;
onmessage = ({ data: { id, method, path, body } }) => {
  queue = queue.then(async () => {
    try { postMessage({ id, reply: await request(method, path, body || '') }); }
    catch (e) { postMessage({ id, error: String(e && e.message || e).slice(-300) }); }
  });
};
