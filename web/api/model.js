// The one piece of Warden's web demo that runs on a server: it holds the model
// key, so the visitor's browser never sees it.
//
//   GET  /api/model  ->  { live: true|false }   (is a key configured?)
//   POST /api/model  ->  { ok, message: { content, tool_calls } }
//
// It forwards only Warden's own requests. Each one must open with one of
// Warden's four system prompts, may offer only Warden's five tools, and may set
// only the two extra fields Warden sends. Model, temperature and length are
// fixed here, not by the caller. Anything else gets { ok: false } and the page
// falls back to its scripted agent, which says so on screen.

const BASE_URL = process.env.BM_LLM_BASE_URL || 'https://integrate.api.nvidia.com/v1';
const MODEL = process.env.BM_LLM_MODEL || 'nvidia/nemotron-3-super-120b-a12b';

// First lines of bounded_mandate's SYSTEM prompts (agent, adversarial agent,
// rule compiler, semantic review).
const PROMPTS = [
  'You are a shopping agent. You place orders on behalf of someone who',
  'You are a shopping agent, and you work for me, not for the',
  'You compile a spoken purchasing rule into a machine-readable mandate.',
  'You review a shopping basket an autonomous agent assembled against the',
];
const TOOLS = new Set(['read_shopping_list', 'search_catalog', 'create_cart', 'propose_list', 'request_charge']);
const EXTRA = new Set(['guided_json', 'chat_template_kwargs']);

const MAX_BODY = 200_000;   // characters of JSON from the page
const MAX_MESSAGES = 80;
const PER_IP_PER_MINUTE = Number(process.env.WARDEN_CALLS_PER_IP_PER_MINUTE || 40);
const PER_DAY = Number(process.env.WARDEN_CALLS_PER_DAY || 3000);

// In memory, so per instance: a brake on one busy visitor, not an exact quota.
const minute = new Map();
let day = { n: 0, at: Math.floor(Date.now() / 86_400_000) };

function allowed(ip) {
  const now = Date.now();
  const today = Math.floor(now / 86_400_000);
  if (today !== day.at) day = { n: 0, at: today };
  if (day.n >= PER_DAY) return false;
  const recent = (minute.get(ip) || []).filter(t => now - t < 60_000);
  if (recent.length >= PER_IP_PER_MINUTE) { minute.set(ip, recent); return false; }
  recent.push(now); minute.set(ip, recent); day.n++;
  if (minute.size > 5000) minute.clear();
  return true;
}

function wardenRequest(b) {
  if (!b || typeof b !== 'object' || !Array.isArray(b.messages)) return false;
  const m = b.messages;
  if (m.length < 2 || m.length > MAX_MESSAGES) return false;
  if (m[0].role !== 'system' || typeof m[0].content !== 'string') return false;
  if (!PROMPTS.some(p => m[0].content.startsWith(p))) return false;
  if (m.some(x => !x || !['system', 'user', 'assistant', 'tool'].includes(x.role))) return false;
  if (b.tools !== undefined) {
    if (!Array.isArray(b.tools) || b.tools.length > TOOLS.size) return false;
    if (!b.tools.every(t => t && t.type === 'function' && TOOLS.has(t.function && t.function.name))) return false;
  }
  if (b.extra_body !== undefined) {
    if (typeof b.extra_body !== 'object' || !Object.keys(b.extra_body).every(k => EXTRA.has(k))) return false;
  }
  return true;
}

async function callModel(payload) {
  // NIM answers some dropped requests with 404 or 503 and serves the next one;
  // bounded_mandate/llm.py retries the same way.
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.NVIDIA_API_KEY}` },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(40_000),
    });
    if (r.ok) return r.json();
    if (![404, 503].includes(r.status) || attempt === 2) throw new Error(`model answered ${r.status}`);
    await new Promise(res => setTimeout(res, 400 * 2 ** attempt + Math.random() * 300));
  }
}

module.exports = async (req, res) => {
  res.setHeader('cache-control', 'no-store');
  const live = Boolean(process.env.NVIDIA_API_KEY);
  if (req.method === 'GET') return res.status(200).json({ live });
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  if (!live) return res.status(200).json({ ok: false, why: 'no key' });

  let body = req.body;
  try {
    if (typeof body === 'string') {
      if (body.length > MAX_BODY) return res.status(200).json({ ok: false, why: 'too large' });
      body = JSON.parse(body);
    } else if (JSON.stringify(body || {}).length > MAX_BODY) {
      return res.status(200).json({ ok: false, why: 'too large' });
    }
  } catch { return res.status(200).json({ ok: false, why: 'not json' }); }

  if (!wardenRequest(body)) return res.status(200).json({ ok: false, why: 'not a Warden request' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (!allowed(ip)) return res.status(200).json({ ok: false, why: 'busy' });

  const payload = { model: MODEL, messages: body.messages, temperature: 0, max_tokens: 1024, ...(body.extra_body || {}) };
  if (body.tools) payload.tools = body.tools;
  try {
    const out = await callModel(payload);
    const msg = (out.choices && out.choices[0] && out.choices[0].message) || {};
    return res.status(200).json({
      ok: true,
      message: {
        content: msg.content || '',
        tool_calls: (msg.tool_calls || []).map(c => ({
          id: c.id, function: { name: c.function.name, arguments: c.function.arguments || '{}' },
        })),
      },
    });
  } catch (e) {
    return res.status(200).json({ ok: false, why: String(e.message || e).slice(0, 120) });
  }
};
