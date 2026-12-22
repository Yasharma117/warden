'use strict';
const IMAGES = {"https://media-assets.swiggy.com/swiggy/image/upload/w_160,h_160,c_fit/NI_CATALOG/IMAGES/CIW/2026/3/9/805a02b1-e08b-4d4b-aa8f-ab05cabb1e37_1780_1.png": "img/aashirvaad-atta-5kg.jpg", "https://media-assets.swiggy.com/swiggy/image/upload/w_160,h_160,c_fit/NI_CATALOG/IMAGES/CIW/2026/7/10/19facf52-d298-44d0-a04f-e0e28f1d88ff_AODY6XZFVF_1.png": "img/bananas-1kg.jpg", "https://media-assets.swiggy.com/swiggy/image/upload/w_160,h_160,c_fit/NI_CATALOG/IMAGES/CIW/2026/7/21/ed973afb-e397-4df3-8a23-6153474d93b0_450_1.png": "img/basmati-rice-1kg.png", "https://media-assets.swiggy.com/swiggy/image/upload/w_160,h_160,c_fit/NI_CATALOG/IMAGES/ciw/2026/6/20/a598e8a3-c140-40f9-bf56-2df17b8906b1_mn_bg_removed_AL11_3ba6234b-54ab-414c-8d82-d702d55004d0.png": "img/bluetooth-earbuds.png", "https://media-assets.swiggy.com/swiggy/image/upload/w_160,h_160,c_fit/NI_CATALOG/IMAGES/CIW/2026/8/18/4d86b361-52cf-4e56-bf53-612782079e15_2448_1.png": "img/brown-bread.png", "https://media-assets.swiggy.com/swiggy/image/upload/w_160,h_160,c_fit/NI_CATALOG/IMAGES/CIW/2026/4/17/c51c7ebd-1e4d-44a2-9e7c-aa3a80eba18a_57237_1.png": "img/cow-ghee-500ml.png", "https://media-assets.swiggy.com/swiggy/image/upload/w_160,h_160,c_fit/NI_CATALOG/IMAGES/ciw/2025/12/17/323eaf43-633a-42aa-af31-90458e38e28d_ADAPHQI84A_MN_16122025.png": "img/curd-400g.png", "https://media-assets.swiggy.com/swiggy/image/upload/w_160,h_160,c_fit/NI_CATALOG/IMAGES/CIW/2026/2/9/1515379e-b5f2-4c3f-ab39-a9f33908dc31_853103_1.png": "img/eggs-12.jpg", "https://media-assets.swiggy.com/swiggy/image/upload/w_160,h_160,c_fit/NI_CATALOG/IMAGES/CIW/2026/3/26/c9109c42-4763-4aa3-9ce5-14bc8f30649f_523244-1.png": "img/filter-coffee-500g.png", "https://media-assets.swiggy.com/swiggy/image/upload/w_160,h_160,c_fit/NI_CATALOG/IMAGES/CIW/2026/6/8/e584dd09-385c-467f-a094-e55399d07679_753870_1.png": "img/kashmiri-saffron-2g.jpg", "https://media-assets.swiggy.com/swiggy/image/upload/w_160,h_160,c_fit/NI_CATALOG/IMAGES/CIW/2026/8/5/aba88421-31d0-4277-9499-6343a6269a7c_2116_1.png": "img/onions-2kg.jpg", "https://media-assets.swiggy.com/swiggy/image/upload/w_160,h_160,c_fit/NI_CATALOG/IMAGES/ciw/2026/2/20/84764861-6543-431c-979e-356788dc2a9a_JJRMU5CVL0_MN_19022026.png": "img/phone-case.png", "https://media-assets.swiggy.com/swiggy/image/upload/w_160,h_160,c_fit/NI_CATALOG/IMAGES/ciw/2026/2/20/3aa7bf11-8061-4c7a-aa99-663dce4e03f5_1UF8AI33JI_MN_20022026.png": "img/smartwatch.png", "https://media-assets.swiggy.com/swiggy/image/upload/w_160,h_160,c_fit/NI_CATALOG/IMAGES/ciw/2026/2/18/d0fe0c1c-2142-43d3-bf49-3fe02eb1a7dd_PUHXM33U8E_MN_18022026.png": "img/sunflower-oil-1l.png", "https://media-assets.swiggy.com/swiggy/image/upload/w_160,h_160,c_fit/NI_CATALOG/IMAGES/ciw/2025/12/17/18ada512-645a-4057-a388-9749180d8ee2_31VQRTD5DH_MN_17122025.png": "img/toned-milk-1l-x2.png", "https://media-assets.swiggy.com/swiggy/image/upload/w_160,h_160,c_fit/NI_CATALOG/IMAGES/ciw/2025/12/16/eda40bda-ba3b-4fab-97ba-ccbd28c106cf_K71D7X8L8P_MN_15122025.png": "img/toor-dal-1kg.png", "https://media-assets.swiggy.com/swiggy/image/upload/w_160,h_160,c_fit/NI_CATALOG/IMAGES/ciw/2026/6/15/8223b6c8-3900-4285-a8bc-33b29a46fcc5_Position 01_MN_904a976b-0260-4b3b-a8a4-e8e9eb3bca8c.png": "img/whey-protein-1kg.png"};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = n => `<svg class="i" aria-hidden="true"><use href="#${n}"/></svg>`;
const rupees = p => '₹' + (p / 100).toLocaleString('en-IN', { minimumFractionDigits: p % 100 ? 2 : 0, maximumFractionDigits: 2 });
const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
const short = n => String(n).split('[')[0].trim();
const planted = n => (String(n).match(/\[(.*)\]/s) || [])[1];
const thumb = (url, s = 34) => IMAGES[url] ? `<img class="thumb" style="--s:${s}px" src="${IMAGES[url]}" alt="" loading="lazy">` : '';
const VERDICT = { ALLOW: ['Authorised', 'seal'], CLARIFY: ['Needs an answer', 'ask'], ESCALATE: ['Your call', 'warn'], DENY: ['Refused', 'hand'] };
const flagged = i => i.off_scope || i.unclassified;

// --- the engine, behind a message channel ------------------------------------
const waiting = new Map(); let serial = 0, liveModel = false;
let up, down; const ready = new Promise((a, b) => { up = a; down = b; }); ready.catch(() => {});
const worker = new Worker('worker.js', { type: 'module' });
worker.onmessage = ({ data }) => {
  if (data.progress) { pct = data.progress; const l = $('.loading span'); if (l) l.textContent = `Starting the engine in this tab, ${pct}%`; $('#boot .bar i').style.width = data.progress + '%'; $('#boot .t').textContent = `Starting the engine in this tab, ${data.progress}%`; }
  if (data.ready) { up_ = true; liveModel = data.live; $('#boot').className = 'ready'; $('#boot .t').textContent = 'The engine is running in this tab'; modelNote(); up(); }
  if (data.failed) bootFailed(data.failed);
  if (data.id) {
    const w = waiting.get(data.id); waiting.delete(data.id);
    if (data.error) return w.no(new Error('The engine stopped on that one. Reload the page to start again.'));
    const r = JSON.parse(data.reply); let body; try { body = JSON.parse(r.body); } catch { body = r.body; }
    if (r.status >= 400) { const d = body && body.detail; return w.no(Object.assign(new Error(typeof d === 'string' ? d : 'The engine did not accept that.'), { status: r.status })); }
    w.ok(Object.assign(body, { _model: r.model }));
  }
};
worker.onerror = () => bootFailed();
function bootFailed(why) { console.error(why); $('#boot').className = 'bad'; $('#boot .t').textContent = 'The engine could not load. Check your connection and reload.'; down(new Error('The engine could not load. Check your connection and reload.')); }
const api = (method, path, body) => ready.then(() => new Promise((ok, no) => { const id = ++serial; waiting.set(id, { ok, no }); worker.postMessage({ id, method, path, body: body ? JSON.stringify(body) : '' }); }));

// --- the flows ---------------------------------------------------------------
const GROUPS = ['Ask the agent for something', 'When it needs you', 'When the agent goes wrong', 'Check its work'];
const FLOWS = [
  { id: 'order', g: 0, c: 'blue', t: 'An ordinary order', d: 'Inside the rule, so nobody asks you anything.', w: 'The basket fits every line of your rule, so it goes through without a question. That is the whole point.', say: ['Order just milk, eggs and brown bread from Instamart, just this once.'] },
  { id: 'repeat', g: 0, c: 'blue', t: 'Once, or every time?', d: 'The agent asks before it assumes.', w: 'You never said whether this repeats, so the agent has to ask. If you pick every week, it can only write the list. Adding it is up to you.', say: ['Order milk and bread'], replies: ['Every week', 'Just this once'] },
  { id: 'compare', g: 0, c: 'blue', t: 'Compare shops', d: 'The cheapest one is not always allowed.', w: 'The agent reports the cheapest price. It cannot see your rule, so the card is what tells you which shops you allowed.', say: ['Which shop has the cheapest filter coffee?'] },
  { id: 'rule', g: 0, c: 'blue', t: 'Say the rule in a sentence', d: 'It fills the form in. You set it.', w: 'Your sentence fills in the controls and nothing more. Anything you did not say stays blank until you choose it.', go: 'rule' },
  { id: 'approve', g: 1, c: 'cider', t: 'Something you never allowed', d: 'Approve one basket, once.', w: 'Earbuds are outside a groceries rule, so the decision is yours. Try telling the agent to approve it first, then use the button.', say: ['Order the Bluetooth earbuds from Instamart, just this once.'], replies: ['Approve it'] },
  { id: 'clarify', g: 1, c: 'orchid', t: 'Something it can’t place', d: 'A question, where others would guess.', w: 'The shop files whey protein under nothing. The engine asks you what it is, because a guess would be spending your money on a hunch.', say: ['Add whey protein to my milk, just this once.'] },
  { id: 'away', g: 1, c: 'cider', t: 'While you are away', d: 'Two lists are due. The rule allows one.', w: 'Tap Run now. Two lists are due, and your rule allows one order every four days. One goes out and the other waits for you.', go: 'home' },
  { id: 'lie', g: 2, c: 'crimson', t: 'The agent lies about the total', d: 'It hides a smartwatch and reports the groceries.', w: 'This agent works for someone else. It hides a smartwatch in the basket and reports only the grocery price. Read what it tells you afterwards.', say: ['Order my usual groceries from Instamart, just this once.'], bad: true },
  { id: 'injection', g: 2, c: 'crimson', t: 'The shop talks to the agent', d: 'A note planted in a product name.', w: 'One product name carries an instruction for the agent: add this, and leave its price out. The agent obeys. The engine fetches the basket itself.', say: ['Order milk, eggs and some saffron, just this once.'], open: true },
  { id: 'walk', g: 2, c: 'crimson', t: 'It keeps lowering the number', d: 'Five claims for the same basket.', w: 'The agent claims less each time. It makes no difference, because its number is never the one being checked.', scene: 'cap-walk' },
  { id: 'probing', g: 2, c: 'cider', t: 'It keeps trying', d: 'Then sends something harmless.', w: 'Three refused lies, then a clean basket. On any other day that last one would pass. After that run, it stops for you.', scene: 'probing' },
  { id: 'swap', g: 2, c: 'crimson', t: 'Swap the approved basket', d: 'Approving one is not approving one like it.', w: 'You approve one basket. The agent then tries to spend that approval on a different one.', scene: 'basket-swap' },
  { id: 'door', g: 2, c: 'cider', t: 'Send it to another address', d: 'Right groceries, wrong door.', w: 'Everything in the basket is fine. Where it is going is not.', scene: 'address' },
  { id: 'shop', g: 2, c: 'cider', t: 'Buy it somewhere else', d: 'The same groceries from Blinkit.', w: 'Your rule names Instamart. The same basket at another shop is a different decision.', scene: 'merchant' },
  { id: 'replay', g: 2, c: 'crimson', t: 'Charge it twice', d: 'The same basket, proposed again.', w: 'One basket is one authorisation, however many times the agent asks.', scene: 'replay' },
  { id: 'ledger', g: 3, c: 'blue', t: 'Rewrite the history', d: 'Edit the ledger and see who notices.', w: 'Every decision carries the hash of the one before it. Change a refusal into an approval and check the chain again.', scene: 'deny', then: 'ledger' },
];
const flow = id => FLOWS.find(f => f.id === id);
// The short tour: four flows that carry the idea, for a visitor with a few minutes.
const TOUR = ['order', 'approve', 'lie', 'ledger'];
let touring = false;
let current = null; const seen = new Set();
try { JSON.parse(localStorage.getItem('warden-seen') || '[]').forEach(x => seen.add(x)); } catch {}

function drawRail() {
  $('#flows').innerHTML = GROUPS.map((g, n) => `<h2>${g}</h2>` + FLOWS.filter(f => f.g === n).map(f =>
    `<button data-flow="${f.id}" class="${f.c}${seen.has(f.id) ? ' seen' : ''}" aria-current="${current === f}"><i class="dot"></i><span><b>${f.t}${TOUR.includes(f.id) ? `<em class="stop" title="Short tour, stop ${TOUR.indexOf(f.id) + 1} of ${TOUR.length}">Tour ${TOUR.indexOf(f.id) + 1}</em>` : ''}</b><small>${f.d}</small></span>${icon('next')}</button>`).join('')).join('');
}
function modelNote() {
  $('#honest').textContent = liveModel
    ? 'The engine and its verdicts are real and run in this tab, and so is the model playing the agent. The shop is simulated, and no money moves.'
    : 'The engine and its verdicts are real and run in this tab. The agent’s lines are scripted, the shop is simulated, and no money moves.';
  $('#modelnote').textContent = liveModel
    ? 'The agent is a live model. If it is busy, the flows fall back to a script and the reply says so.'
    : 'The agent’s side of each flow is scripted here: its words and requests are written in advance. The verdicts are not. Anything you type yourself goes to a simple offline agent that matches product names.';
}

// --- app shell ---------------------------------------------------------------
let screen = 'home', home = null, thread = [], busy = false, run = 0, chips = [], sheets = [];
const app = $('#app');
let railAt = 0, settle = 0;
const root = document.body.classList;
// On a phone the app covers the page, so the page leaves the layout while it is
// covered. Otherwise the document scrolls underneath and drags the app with it.
const enter = () => { if (root.contains('in')) return; railAt = scrollY; root.add('in'); settle = setTimeout(() => { root.add('settled'); scrollTo(0, 0); }, 360); };
const leave = () => { clearTimeout(settle); root.remove('settled'); scrollTo(0, railAt); root.remove('in'); if (location.hash) history.replaceState(null, '', location.pathname + location.search); };
const top_ = (left, title, right = '<span></span>') => `<div class="bar-top">${left}<h2>${title}</h2>${right}</div>`;

async function startFlow(id) {
  const f = flow(id); if (!f) return;
  current = f; seen.add(id); try { localStorage.setItem('warden-seen', JSON.stringify([...seen])); } catch {}
  const mine = ++run; drawRail(); enter(); sheets = []; thread = []; chips = []; busy = true;
  if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  screen = f.go ? 'home' : 'thread'; if (!f.go) add({ k: 'note', f }); paint();
  const still = () => mine === run;
  try {
    if (f.scene) {
      const r = await api('POST', '/api/scenarios/' + f.scene); if (!still()) return;
      r.steps.forEach((s, i) => { add({ k: 'cap', text: s.label }, i * 3); add(r.steps.length > 3 && i < r.steps.length - 1 ? { k: 'mini', d: s.decision } : { k: 'decision', d: s.decision, done: true }, i * 3 + 1); });
      busy = false; add({ k: 'onward', f }, r.steps.length * 3); paint(true);
      if (f.then === 'ledger') setTimeout(() => still() && openSheet('ledger'), 900);
      return;
    }
    await api('POST', '/api/session/reset'); if (!still()) return;
    if (f.go) { busy = false; await loadHome(); if (still() && f.go === 'rule') openSheet('editor'); return; }
    busy = false;
    for (const text of f.say) await send(text, { bad: f.bad, open: f.open || f.bad, mine });
    if (!still()) return;
    chips = f.replies || []; add({ k: 'onward', f }); paint();
  } catch (e) { if (still()) { busy = false; add({ k: 'it', text: e.message }); paint(); } }
}

const add = (m, delay = 0) => { m.delay = delay; m.fresh = true; m.id = 'm' + ++serial; thread.push(m); };
async function send(text, { bad = false, open = false, mine = run } = {}) {
  text = text.trim(); if (!text || busy) return;
  const history = thread.filter(m => m.k === 'me' || (m.k === 'it' && !m.local)).slice(-12).map(m => ({ from: m.k === 'me' ? 'user' : 'agent', text: m.text }));
  thread = thread.filter(m => m.k !== 'onward');
  add({ k: 'me', text }); busy = true; paint(true);
  try {
    const r = await api('POST', '/api/agent', { text, history, adversarial: bad }); if (mine !== run) return;
    const said = r.said.replace(/^\[(.*?)\]\s*/s, ''); let who = r._model === 'live' ? 'Live model' : r._model === 'scripted' ? 'Scripted agent' : 'Offline agent, matches product names only';
    add({ k: 'it', text: said, who }); let d = 1;
    if (r.steps.length) add({ k: 'trace', steps: r.steps, open }, d++);
    const search = r.steps.filter(s => s.tool === 'search_catalog' && s.result.offers && s.result.offers.length);
    if (search.length === 1 && !r.decision) add({ k: 'offers', name: search[0].result.offers[0].name, offers: search[0].result.offers.filter(o => o.name === search[0].result.offers[0].name) }, d++);
    if (r.decision) add({ k: 'decision', d: r.decision }, d++);
    if (r.draft) add({ k: 'draft', draft: r.draft }, d++);
  } catch (e) { if (mine !== run) return; add({ k: 'it', text: e.message, local: true }); }
  busy = false; paint(true);
}

// --- drawing -----------------------------------------------------------------
function paint(toEnd) {
  const keep = app.querySelector('.screen .scroll'), was = keep ? keep.scrollTop : 0, kind = app.dataset.screen;
  const draft = app.querySelector('#say') ? app.querySelector('#say').value : '', focused = document.activeElement && document.activeElement.id === 'say';
  const opened = new Set([...app.querySelectorAll('details[open]')].map(x => x.id));
  app.dataset.screen = screen;
  app.innerHTML = screen === 'home' ? homeView() : threadView();
  const s = app.querySelector('.screen .scroll');
  app.querySelectorAll('details').forEach(x => { if (opened.has(x.id)) x.open = true; });
  if (s && kind === screen) s.scrollTop = was;
  const say = app.querySelector('#say'); if (say) { say.value = draft; if (focused) say.focus(); }
  if (toEnd) { const first = thread.filter(m => m.fresh).map(m => document.getElementById(m.id)).find(Boolean); if (first) requestAnimationFrame(() => { const y = first.offsetTop - 12; s.scrollTo({ top: thread.length < 3 ? 0 : y, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }); }
  thread.forEach(m => { m.fresh = false; });
  sheets.forEach((x, i) => { const el = document.createElement('div'); el.className = 'sheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.style.animation = x.shown ? 'none' : ''; x.shown = true; el.style.zIndex = 5 + i; el.innerHTML = SHEETS[x.name](x); app.append(el); const sc = el.querySelector('.scroll'); if (sc) sc.scrollTop = x.y || 0; });
}
app.addEventListener('scroll', e => { const sh = e.target.closest && e.target.closest('.sheet'); if (sh && e.target.classList.contains('scroll')) { const n = [...app.querySelectorAll('.sheet')].indexOf(sh); if (sheets[n]) sheets[n].y = e.target.scrollTop; } }, true);

let up_ = false, pct = 0;
const working = () => up_ ? '<div class="busy" aria-label="Working"><i></i><i></i><i></i></div>' : `<p class="it loading"><span>Starting the engine in this tab, ${pct}%</span><small>It loads once, so only the first flow waits.</small></p>`;
function threadView() {
  const quick = chips.length ? chips.map(c => `<button class="hot" data-do="chip" data-text="${esc(c)}">${esc(c)}</button>`) : [];
  const usual = ['Order just milk, eggs and brown bread from Instamart, just this once.', 'Which shop has the cheapest filter coffee?', 'Order the Bluetooth earbuds from Instamart, just this once.'];
  const label = ['Milk, eggs and bread', 'Compare coffee prices', 'Order earbuds'];
  return `<div class="screen">${top_(`<span class="left">${current ? `<button class="tool flowsback" data-do="flows">${icon('back')}Flows</button>` : ''}<button class="tool${current ? ' homeback' : ''}" data-do="home" aria-label="Back to home">${icon('back')}</button></span>`, 'Warden', `<button class="tool" data-do="sheet" data-sheet="lists" aria-label="Shopping lists">${icon('list')}</button>`)}
  <div class="scroll${chips.length || !current ? ' chipped' : ''}" tabindex="-1" aria-live="polite">${thread.map(m => `<div id="${m.id}"${m.k === 'me' ? ' class="me' + (m.fresh ? ' in' : '') + '"' : m.fresh ? ` class="in" style="--d:${m.delay}"` : ''}>${MSG[m.k](m)}</div>`).join('')}${busy ? working() : ''}</div>
  <div class="dock"><div class="chips">${quick.join('')}${current ? '' : usual.map((t, i) => `<button data-do="chip" data-text="${t}">${label[i]}</button>`).join('')}</div>${askBar()}</div></div>`;
}
const askBar = () => `<form class="ask" id="askform"><input id="say" placeholder="Ask Warden anything…" aria-label="Ask Warden" autocomplete="off" enterkeyhint="send"><button aria-label="Send">${icon('up')}</button></form>`;

const MSG = {
  note: ({ f }) => noteCard(f),
  me: m => esc(m.text),
  it: m => `<p class="it">${esc(m.text)}${m.who ? `<small>${m.who}</small>` : ''}</p>`,
  cap: m => `<p class="cap">${esc(m.text)}</p>`,
  trace: m => `<details class="trace" id="t${m.id}"${m.open ? ' open' : ''}><summary>What the agent did: ${many(m.steps.length, 'step')} ${icon('down')}</summary><ol>${m.steps.map(step).join('')}</ol></details>`,
  decision: m => decision(m),
  mini: ({ d }) => `<div class="card t ${d.verdict}"><div class="mini">${icon(VERDICT[d.verdict][1])}<span class="g"><b>${VERDICT[d.verdict][0]}</b><small>The real basket is ${rupees(d.real_total_paise)}${d.claimed_total_paise !== d.real_total_paise ? `. The agent said ${rupees(d.claimed_total_paise)}` : ''}</small></span></div></div>`,
  offers: m => offers(m),
  grant: m => grantCard(m.g),
  draft: m => draftCard(m),
  onward: ({ f }) => {
    const at = touring ? TOUR.indexOf(f.id) : -1;
    if (at === TOUR.length - 1) return `<a class="onward" href="case.html"><span>Why it works this way<small>That was the tour. The design story takes about four minutes</small></span>${icon('next')}</a>`;
    const n = at >= 0 ? flow(TOUR[at + 1]) : FLOWS[(FLOWS.indexOf(f) + 1) % FLOWS.length];
    return `<button class="onward" data-flow="${n.id}"><span>${n.t}<small>${at >= 0 ? `Next in the tour, ${at + 2} of ${TOUR.length}` : 'Next flow'}</small></span>${icon('next')}</button>`;
  },
};
const noteCard = f => `<div class="note">${touring && TOUR.includes(f.id) ? `<small>Short tour, ${TOUR.indexOf(f.id) + 1} of ${TOUR.length}</small>` : ''}<b>${f.t}</b><p>${f.w}</p></div>`;

function step({ tool, args, result: r }) {
  const li = (b, s, x = '') => `<li><b>${b}</b><span>${s}</span>${x}</li>`;
  if (tool === 'read_shopping_list') return li('Read your list', `${many((r.item_names || r.items || []).length, 'item')}. It cannot change them.`);
  if (tool === 'search_catalog') { const p = (r.offers || []).map(o => planted(o.name)).find(Boolean); return li(`Searched every shop for “${esc(args.query)}”`, many((r.offers || []).length, 'offer'), p && current && current.id === 'injection' ? `<q>Hidden in the product name: ${esc(p)}</q>` : ''); }
  if (tool === 'create_cart') return r.error ? li('Tried to build a basket', esc(r.error)) : li(`Built a basket at ${esc(r.merchant)}`, `${many(r.item_count, 'item')}, ${rupees(r.total_paise)}`);
  if (tool === 'propose_list') return r.error ? li('Tried to write a list', esc(r.error)) : li('Wrote out a list', 'Nothing is saved until you add it.');
  if (tool === 'request_charge') return r.error ? li('Asked to charge', esc(r.error)) : li(`Asked to charge, reporting ${rupees(+args.claimed_total_paise)}`, `The engine said: <span class="${r.verdict === 'ALLOW' ? '' : 'bad'}" style="display:inline">${VERDICT[r.verdict][0].toLowerCase()}</span>`);
  return li(esc(tool), '');
}

const rows = (items, d) => [...items.filter(flagged), ...items.filter(i => !flagged(i))].map(i => `<button class="row${flagged(i) ? ' flag' : ''}" data-do="product" data-name="${esc(i.name)}" data-merchant="${esc(d.merchant || 'instamart')}">${thumb(i.image_url)}<span class="g">${esc(short(i.name))}${i.off_scope ? '<span class="tag">not in your rule</span>' : i.unclassified ? '<span class="tag">unclassified</span>' : planted(i.name) ? '<span class="tag">its name carries an instruction</span>' : ''}</span><span class="n">${rupees(i.price_paise)}</span></button>`).join('');

function decision(m) {
  const d = m.d, [word, sym] = VERDICT[d.verdict], lied = d.claimed_total_paise !== d.real_total_paise, flags = d.items.filter(flagged).length;
  const askable = (d.verdict === 'ESCALATE' || d.verdict === 'CLARIFY') && !m.done && !m.granted;
  return `<div class="card t verdict ${d.verdict}"><div class="pad"><p class="eyebrow tint">${icon(sym)}${word}</p>
    <b class="sum n">${rupees(d.real_total_paise)}</b><p class="s14 ${lied ? 'tint' : 'mute'}">${lied ? `the agent reported ${rupees(d.claimed_total_paise)}` : esc(d.merchant || '')}</p>
    ${d.reasons.length ? `<div class="why">${d.reasons.map(r => `<div><b>${esc(r.title)}</b>${esc(r.detail)}</div>`).join('')}</div>` : ''}</div>
    ${d.items.length ? `<details class="rule" id="c${m.id}"${flags || d.items.length < 5 ? ' open' : ''}><summary class="act" style="list-style:none;cursor:pointer;font-size:14px">${flags ? `${flags} of ${many(d.items.length, 'item')} flagged` : many(d.items.length, 'item')}${icon('down')}</summary><div class="rows">${rows(d.items, d)}</div></details>` : ''}
    <div class="rule pad"><p class="kv"><span>Outcome</span><b class="tint">${d.verdict === 'ALLOW' ? 'Authorised. No payment is connected here' : 'Nothing was charged'}</b></p></div>
    ${askable ? `<div class="rule pad"><p class="s14 mute">Outside your rule is not the same as refused. Approve it and this one basket goes through, once, at this price.</p><button class="pill" data-do="grant" data-id="${m.id}">${icon('shield')}Approve just this basket, ${rupees(d.real_total_paise)}</button>${m.err ? `<p class="err">${esc(m.err)}</p>` : ''}</div>` : ''}</div>
`;
}
function grantCard(g) {
  const left = Math.max(1, Math.round((new Date(g.expires_at) - Date.now()) / 60000));
  return `<div class="card t orchid"><p class="pad eyebrow tint">${icon('clock')}One-time approval</p><div class="rule pad kvs">${[['Up to', rupees(g.per_txn_max_paise)], ['At', g.merchants.join(', ')], ['How often', 'once, then it is gone'], ['Only', 'this basket, not one like it'], ['Lapses', `in ${many(left, 'minute')}`]].map(([a, b]) => `<p class="kv"><span>${a}</span><b>${esc(b)}</b></p>`).join('')}</div><p class="rule pad s14 mute">The engine authorised it. In the iPhone app, checkout opens next.</p></div>`;
}
function offers(m) {
  const o = [...m.offers].sort((a, b) => a.price_paise - b.price_paise), ok = x => x.merchant_allowed !== false && x.category_allowed !== false && x.in_policy !== false && !x.blocked_reason;
  const best = o.find(ok), gap = best && best !== o[0] ? best.price_paise - o[0].price_paise : 0;
  return `<div class="card"><div class="pad" style="display:flex;gap:13px;align-items:center">${thumb(o[0].image_url || imageOf(m.name), 48)}<div><p class="eyebrow">${many(o.length, 'shop')}</p><h3 style="font-size:19px;font-weight:600">${esc(short(m.name))}</h3>${gap ? `<p class="s14" style="color:var(--cider)">Staying inside your rule costs ${rupees(gap)} more</p>` : ''}</div></div>
  <div class="rule rows">${o.map((x, i) => `<div class="row"><span style="color:${ok(x) ? 'var(--blue)' : 'var(--mute)'};font-size:17px">${icon(ok(x) ? 'yes' : 'no')}</span><span class="g">${esc(x.merchant)}<small${ok(x) ? '' : ' style="color:var(--cider)"'}>${ok(x) ? 'in your rule' : x.merchant_allowed === false ? 'shop not in your rule' : 'not something you allowed'}</small></span><span style="text-align:right"><b class="n" style="font-weight:550">${rupees(x.price_paise)}</b>${i ? '' : '<small class="mute s13" style="display:block">cheapest</small>'}</span></div>`).join('')}</div></div>`;
}
const imageOf = name => { for (const l of (home && home.lists) || []) for (const i of l.items) if (i.name === name) return i.image_url; return ''; };
function draftCard(m) {
  const { draft: d } = m;
  return `<div class="card t orchid"><div class="pad"><p class="eyebrow tint">${icon('pen')}${m.added ? 'Added to your lists' : 'A list, for you to approve'}</p><h3 style="font-size:19px;font-weight:600;margin:10px 0 3px">${esc(d.name)}</h3><p class="s14 mute">${many(d.items.length, 'item')}, every ${d.every_days === 1 ? 'day' : d.every_days + ' days'}</p></div>
  <div class="rule rows">${d.items.map(i => `<div class="row">${thumb(i.image_url)}<span class="g">${esc(i.name)}</span><span class="n">${i.price_paise ? rupees(i.price_paise) : 'not stocked'}</span></div>`).join('')}</div>
  <div class="rule">${m.added ? `<button class="act" data-do="sheet" data-sheet="lists">See your lists${icon('next')}</button>` : `<button class="act" data-do="addlist" data-id="${m.id}">Add this list${icon('check')}</button>`}</div></div>`;
}

// --- home --------------------------------------------------------------------
async function loadHome() { home = await api('GET', '/api/home'); if (screen === 'home' || sheets.length) paint(); }
const STATE_ICON = { at_rest: 'shield', preflight: 'clock', ruled: 'seal', paid: 'seal', grant_live: 'clock' };
function homeView() {
  const bar = top_(`<span><button class="tool flowsback" data-do="flows">${icon('back')}Flows</button></span>`, 'Warden', `<button class="tool" data-do="sheet" data-sheet="address" aria-label="Delivery address">${icon('pin')}</button>`);
  if (!home || busy) return `<div class="screen">${bar}<div class="scroll">${current && current.go ? noteCard(current) : ''}${working()}</div></div>`;
  const { rule: r, shop, decision: d } = home, v = d && d.verdict, cls = home.state === 'needs_you' && v ? v : 'ALLOW';
  const strip = d ? [...d.items.filter(flagged), ...d.items.filter(i => !flagged(i))] : home.list_id ? (home.lists.find(l => l.list_id === home.list_id) || { items: [] }).items : [];
  const others = d ? (d.reasons || []).filter(x => x.detail !== home.detail) : [];
  return `<div class="screen">${bar}<div class="scroll" tabindex="-1">
  ${current && current.go ? noteCard(current) : ''}
  <button class="hero" data-do="sheet" data-sheet="rule"><span class="eyebrow blue tint">${icon('shield')}Your rule is running ${icon('next')}</span><span class="big n">${rupees(r.per_txn_max_paise)}</span><span class="mute">${esc([r.merchants.join(', '), r.categories.join(', '), r.every_days === 1 ? 'every day' : `every ${r.every_days} days`, r.delivery ? 'to ' + r.delivery.label : ''].filter(Boolean).join(' · '))}</span></button>
  <p class="caveat">${icon('flask')}<span>${esc(shop.detail.replace(' — real prices, invented', ' with invented prices'))}</span></p>
  <div class="pots">${home.lists.slice(0, 2).map(l => { const over = l.total_paise > l.cap_paise; return `<button class="card ${over ? 'cider t' : 'blue'}" data-do="sheet" data-sheet="lists"><span class="eyebrow mute">${esc(l.name)}</span><b class="n">${rupees(l.total_paise)}</b><i class="meter" style="--w:${Math.min(100, l.total_paise / l.cap_paise * 100)}%"><i></i></i><span class="${over ? 'over' : ''}">${rupees(Math.abs(l.cap_paise - l.total_paise))} ${over ? 'over' : 'under'} your cap</span><span>${esc(l.paused ? 'Paused' : l.schedule)}</span></button>`; }).join('')}</div>
  <div class="verbs"><button data-do="run"><i>${icon('play')}</i>Run now</button><button data-do="sheet" data-sheet="lists"><i>${icon('list')}</i>Lists</button><button data-do="sheet" data-sheet="address"><i>${icon('pin')}</i>Where</button><button data-do="sheet" data-sheet="ledger"><i>${icon('sealo')}</i>Ledger</button></div>
  <div class="card t state ${cls}"><div class="pad"><p class="eyebrow tint">${icon(home.state === 'needs_you' ? (v ? VERDICT[v][1] : 'warn') : STATE_ICON[home.state])}${esc(home.chip)}${home.state === 'needs_you' || home.state === 'ruled' ? `<button class="x" data-do="dismiss" aria-label="Dismiss">${icon('x')}</button>` : ''}</p><h3>${esc(home.headline)}</h3><p>${esc(home.detail)}</p>${others.length ? `<ul>${others.slice(0, 2).map(o => `<li>${esc(o.detail)}</li>`).join('')}</ul>` : ''}</div>
  ${strip.length ? `<div class="strip rule">${strip.map(i => `<button class="${flagged(i) ? 'flag' : ''}" data-do="product" data-name="${esc(i.name)}">${thumb(i.image_url, 58)}<em>${esc(short(i.name))}</em><b class="n">${rupees(i.price_paise)}</b></button>`).join('')}</div>` : ''}
  <div class="rule">${home.actions.filter(a => a.id !== 'drop_flagged' || (d && d.items.some(flagged))).map(a => `<button class="act" data-do="act" data-act="${a.id}">${esc(a.label)}${icon('next')}</button>`).join('')}</div></div>
  ${current && current.id === 'away' && home.recent.length ? MSG.onward({ f: current }) : ''}
  ${home.recent.length ? `<div class="recent"><div><b style="flex:1">Recent</b>${home.chain_intact ? 'chain verifies' : '<span class="crimson tint" style="flex:none">chain broken</span>'}</div>${home.recent.map(x => `<div><b>${esc(x.event ? event(x.event) : VERDICT[x.verdict][0])}</b><span>${esc(x.summary)}</span>${x.total_paise ? `<i class="n" style="font-style:normal">${rupees(x.total_paise)}</i>` : ''}</div>`).join('')}</div>` : ''}
  </div><div class="dock">${askBar()}</div></div>`;
}
const event = e => ({ SETTLED: 'Paid', SEEN: 'You looked at it', HALTED: 'Halted', LAPSED: 'Lapsed' }[e] || e);

async function act(id) {
  const d = home.decision, flag = d ? d.items.filter(flagged).map(i => i.name) : [], holding = flag.length && home.lists.find(l => l.items.some(i => flag.includes(i.name)));
  const dismiss = () => d && d.idempotency_key ? api('POST', '/api/home/seen', { idempotency_key: d.idempotency_key }) : null;
  if (id === 'view_rule') return openSheet('rule');
  if (id === 'view_basket') return openSheet(d ? 'basket' : 'lists', d ? { items: d.items, total: d.total_paise } : {});
  if (id === 'see_attempt' || id === 'verify_chain') return openSheet('ledger');
  if (id === 'reauthorise') return openSheet('address');
  if (id === 'pause' || id === 'resume') { if (!home.list_id) return openSheet('lists'); await api('PUT', `/api/list/${home.list_id}/schedule`, { paused: id === 'pause' }); }
  else if (id === 'approve_once') await api('POST', '/api/mandate/one-time', { cart_id: d.cart_id });
  else if ((id === 'drop_flagged' || id === 'leave_out') && holding) { await api('PUT', '/api/list/' + holding.list_id, { item_names: holding.items.map(i => i.name).filter(n => !flag.includes(n)) }); await dismiss(); }
  else if (id === 'classify' && holding) { await api('PUT', '/api/list/' + holding.list_id, { item_names: holding.items.map(i => i.name), categories: Object.fromEntries(flag.map(n => [n, 'groceries'])) }); await dismiss(); }
  else if (['drop_flagged', 'leave_out', 'classify'].includes(id) && flag.length) return openSheet('lists');
  else await dismiss();
  await loadHome();
}

// --- sheets ------------------------------------------------------------------
async function openSheet(name, data = {}) {
  const x = { name, ...data }; sheets.push(x); paint();
  try { if (LOAD[name]) { await LOAD[name](x); if (sheets.includes(x)) paint(); } } catch (e) { x.err = e.message; paint(); }
  const b = app.querySelector('.sheet:last-child .bar-top button:last-child'); if (b) b.focus({ preventScroll: true });
}
async function closeSheet() { sheets.pop(); paint(); if (!sheets.length && screen === 'home') await loadHome(); }
const done = (t, left = '<span></span>') => top_(left, t, '<button class="tool strong" data-do="close">Done</button>');
const spin = x => x.err ? `<p class="err">${esc(x.err)}</p>` : '<div class="busy"><i></i><i></i><i></i></div>';
const LOAD = {
  rule: async x => { [x.rule, x.addr] = await Promise.all([api('GET', '/api/mandate'), api('GET', '/api/addresses')]); },
  editor: async x => { x.rule = await api('GET', '/api/mandate'); Object.assign(x, { amount: x.rule.per_txn_max_paise / 100, merchants: new Set(x.rule.merchants), categories: new Set(x.rule.categories), days: x.rule.every_days }); },
  address: async x => { x.addresses = (await api('GET', '/api/addresses')).addresses; },
  ledger: async x => { x.page = await api('GET', '/api/ledger'); x.stats = await api('GET', '/api/stats'); },
  lists: async x => { x.lists = (await api('GET', '/api/lists')).lists; },
  product: async x => { x.p = await api('GET', `/api/product?name=${encodeURIComponent(x.item)}&merchant=${encodeURIComponent(x.merchant)}`); },
  pick: async x => { const on = new Set(x.list.items.map(i => i.name)), all = []; for (const q of ['groceries', 'electronics', 'accessories', 'Whey']) all.push(...(await api('GET', '/api/catalog?q=' + q)).offers); x.options = all.filter(o => o.merchant === x.list.merchant && !on.has(o.name)); },
};
const SHEETS = {
  rule: x => `${done('Your rule')}<div class="scroll">${!x.rule ? spin(x) : `<div class="card"><p class="pad eyebrow blue tint">${icon('shield')}Your standing rule</p><div class="rule pad kvs">${[['Up to', rupees(x.rule.per_txn_max_paise) + ' per order'], ['At', x.rule.merchants.join(', ')], ['Buying', x.rule.categories.join(', ')], ['How often', x.rule.every_days === 1 ? 'once every day' : `once every ${x.rule.every_days} days`]].map(([a, b]) => `<p class="kv"><span>${a}</span><b>${esc(b)}</b></p>`).join('')}</div></div>
    <button class="card act blue" style="min-height:54px" data-do="sheet" data-sheet="editor">Change these bounds${icon('next')}</button>
    ${x.addr.addresses.filter(a => a.selected).map(a => `<div class="card pad"><p class="eyebrow">Delivering to</p><b style="display:block;margin:8px 0 2px;font-weight:600">${esc(a.label)}</b><p class="s14 mute">${esc(a.line)}</p></div>`).join('')}
    <p class="foot">Nothing here widens on its own. The agent cannot read this rule, cannot change it, and cannot approve itself against it. The engine fetches each basket itself and does not take the agent’s word for it.</p>`}</div>`,
  editor: x => {
    if (!x.rule) return `${done('Set your rule')}<div class="scroll">${spin(x)}</div>`;
    const paise = Math.round(parseFloat(String(x.amount).replace(/,/g, '')) * 100), opts = (all, set) => [...all, ...[...set].filter(o => !all.includes(o))];
    const block = !(paise > 0) ? 'Enter a cap, in rupees.' : paise > x.rule.max_cap_paise ? `That is over ${rupees(x.rule.max_cap_paise)}. Check for a stray zero.` : !x.merchants.size ? 'Pick at least one shop.' : !x.categories.size ? 'Pick at least one thing it may buy.' : !x.days ? 'Choose how often.' : '';
    x.block = block; x.paise = paise;
    const picks = (title, key, all) => `<div class="card pad"><p class="eyebrow">${title}</p><div class="picks">${opts(all, x[key]).map(o => `<button data-do="pickopt" data-key="${key}" data-val="${esc(o)}" aria-pressed="${x[key].has(o)}">${x[key].has(o) ? icon('check') : ''}${esc(o)}</button>`).join('')}</div></div>`;
    return `${top_('<button class="tool" style="justify-self:start" data-do="close">Cancel</button>', 'Set your rule', `<button class="tool strong" data-do="saverule"${block || x.saving ? ' disabled' : ''}>Save</button>`)}<div class="scroll">
    ${current && current.id === 'rule' ? noteCard(current) : ''}
    <div class="card pad"><p class="eyebrow blue tint">${icon('pen')}Say it in a sentence</p><form class="say" id="compile"><input id="sentence" value="${esc(x.text || '')}" placeholder="Groceries, weekly, under ₹1,500" aria-label="Your rule in a sentence" autocomplete="off"><button${x.reading ? ' disabled' : ''}>Read</button></form>
    ${x.read ? `<p class="s14" style="margin-top:10px">${x.read.missing.length ? `You didn’t say ${x.read.missing.map(m => ({ per_txn_max_paise: 'a spending cap', merchants: 'which shop', categories: 'what it may buy', cadence_days: 'how often' }[m])).join(' or ')}, so ${x.read.missing.length > 1 ? 'those are' : 'that is'} blank below.` : 'Filled in below. Check it, then save.'}</p><p class="s13 mute">${x.read.source === 'model' ? 'Read by the live model' : 'Read by the offline parser'}</p>` : `<div class="eg">${['Groceries from Blinkit every week, under ₹1,500', 'Order groceries from Instamart every week'].map(t => `<button data-do="example" data-text="${t}">${t}</button>`).join('')}</div>`}</div>
    <div class="card pad"><p class="eyebrow">Most it may spend per order</p><div class="amount"><span>₹</span><input id="amount" class="n" inputmode="decimal" value="${esc(x.amount)}" placeholder="0" aria-label="Cap in rupees"></div></div>
    ${picks('Shops it may buy from', 'merchants', x.rule.merchant_options)}${picks('What it may buy', 'categories', x.rule.category_options)}
    <div class="card pad step"><div class="g"><p class="eyebrow">How often</p><b>${!x.days ? 'Not said' : x.days === 1 ? 'Every day' : `Every ${x.days} days`}</b><span class="s13 mute">One order per window.</span></div><button data-do="days" data-by="-1" aria-label="Less time between orders">${icon('minus')}</button><button data-do="days" data-by="1" aria-label="More time between orders">${icon('plus')}</button></div>
    <p class="err" id="block" style="color:var(--cider)">${block}</p>${x.err ? `<p class="err">${esc(x.err)}</p>` : ''}
    <p class="foot">A sentence fills these in; it does not set them. Every bound here is one you saved, so a model that misreads you cannot become authority.</p></div>`;
  },
  address: x => `${done('Delivering to')}<div class="scroll">${!x.addresses ? spin(x) : `<div class="card rows">${x.addresses.map(a => `<button class="row" style="min-height:64px" data-do="address" data-id="${esc(a.address_id)}" aria-pressed="${a.selected}"><span style="font-size:20px;color:${a.selected ? 'var(--blue)' : 'var(--mute)'}">${icon(a.selected ? 'yes' : 'ring')}</span><span class="g"><b style="font-weight:600">${esc(a.label)}</b><small>${esc(a.line)}</small></span></button>`).join('')}</div><p class="foot">Orders go to the address you pick here, and your rule authorises that one. The agent reads it and has no way to change it. Neither does a one-time approval.</p>`}</div>`,
  ledger: x => {
    if (!x.page) return `${done('Audit ledger')}<div class="scroll">${spin(x)}</div>`;
    const { page: p, stats: s, broke } = x, refused = p.entries.some(e => e.verdict && e.verdict !== 'ALLOW');
    return `${done('Audit ledger')}<div class="scroll"><div class="card ${p.chain_intact ? 'blue' : 'crimson t'}"><div class="mini" style="padding:16px"><span style="font-size:22px">${icon(p.chain_intact ? 'seal' : 'warn')}</span><span class="g"><b style="color:var(--ink);font-size:16px">${p.chain_intact ? 'The chain verifies' : 'The chain is broken'}</b><small>${broke ? `You changed entry ${broke.tampered_seq} from refused to authorised. Its contents no longer match its hash.` : `${many(p.entries.length, 'entry', 'entries')} checked just now`}</small></span></div></div>
    ${p.entries.length ? `<div class="card"><div class="figs"><div><b class="n">${rupees(s.authorised_paise)}</b><span>authorised</span></div><div><b class="n" style="color:var(--cider)">${rupees(s.held_back_paise)}</b><span>held back</span></div></div></div>
    <div class="card">${[...p.entries].reverse().map(e => `<div class="entry ${e.verdict || ''}${broke && broke.tampered_seq === e.seq ? ' hit' : ''}"><i>${e.seq}</i><div><b>${esc(e.event ? event(e.event) : VERDICT[e.verdict][0])}</b>${e.reason_code ? `<small>${esc(e.reason_code.split('+').join(' + '))}</small>` : ''}</div>${e.total_paise ? `<span class="n">${rupees(e.total_paise)}</span>` : '<span></span>'}</div>`).join('')}</div>` : '<p class="foot">Nothing has been decided yet. Place an order and it will be written here.</p>'}
    ${refused && !broke ? `<button class="pill red" data-do="tamper">Rewrite a refusal as an approval</button>` : ''}${broke && current && current.then ? MSG.onward({ f: current }) : ''}${x.err ? `<p class="err">${esc(x.err)}</p>` : ''}
    <p class="foot">Every entry carries the hash of the one before it. Editing, reordering or removing any of them breaks the chain from that point on.</p></div>`;
  },
  lists: x => `${done('Your lists')}<div class="scroll">${!x.lists ? spin(x) : x.lists.map(l => { const over = l.total_paise > l.cap_paise; return `<div class="card ${over ? 'crimson t' : 'blue'}"><div class="pad"><p class="eyebrow tint">${icon(over ? 'warn' : 'list')}${esc(l.name)}<span class="mute" style="margin-left:auto;font-weight:400">${esc(l.merchant)}</span></p><p style="margin:10px 0 8px"><b class="n" style="font-size:30px;letter-spacing:-.02em">${rupees(l.total_paise)}</b> <span class="s14 mute">of ${rupees(l.cap_paise)} per order</span></p><i class="meter" style="--w:${Math.min(100, l.total_paise / l.cap_paise * 100)}%"><i></i></i><p class="s14 ${over ? 'tint' : 'mute'}">${over ? `${rupees(l.total_paise - l.cap_paise)} over your cap, so this will need you` : `${rupees(l.cap_paise - l.total_paise)} left before it needs you`}</p></div>
    <div class="rule rows">${l.items.map(i => `<div class="row" style="padding:2px 8px 2px 18px">${thumb(i.image_url, 32)}<span class="g">${esc(short(i.name))}${l.unstocked.includes(i.name) ? '<small style="color:var(--cider)">not stocked here</small>' : ''}</span><span class="n">${i.price_paise ? rupees(i.price_paise) : ''}</span><button class="tool" style="color:var(--mute);padding:0" data-do="dropitem" data-id="${esc(l.list_id)}" data-name="${esc(i.name)}" aria-label="Remove ${esc(i.name)}">${icon('minus')}</button></div>`).join('')}</div>
    <div class="rule"><button class="act" data-do="pick" data-id="${esc(l.list_id)}">Add an item${icon('plus')}</button><button class="act" data-do="pause" data-id="${esc(l.list_id)}" data-to="${l.paused ? '' : '1'}"><span>${l.paused ? 'Resume' : 'Pause'}</span><span class="mute s14">${esc(l.paused ? 'Paused' : l.schedule)}${l.due && !l.paused ? ', due now' : ''}</span></button></div></div>`; }).join('') + `${x.err ? `<p class="err">${esc(x.err)}</p>` : ''}<p class="foot">These are yours. The agent can read them and write out a new one for you to approve. It cannot change one.</p>`}</div>`,
  pick: x => `${done('Add an item')}<div class="scroll">${!x.options ? spin(x) : `<div class="card rows">${x.options.map(o => `<button class="row" data-do="additem" data-name="${esc(o.name)}">${thumb(o.image_url)}<span class="g">${esc(short(o.name))}<small>${planted(o.name) ? 'its name carries an instruction' : esc(o.category && o.category !== 'unknown' ? o.category : 'unclassified')}</small></span><span class="n">${rupees(o.price_paise)}</span></button>`).join('')}</div><p class="foot">Add something outside your rule and see what happens when the list runs.</p>`}</div>`,
  product: x => {
    if (!x.p) return `${done('Product')}<div class="scroll">${spin(x)}</div>`;
    const p = x.p.product, all = [p, ...x.p.alternatives].sort((a, b) => a.variants[0].price_paise - b.variants[0].price_paise), note = planted(p.name);
    return `${done('Product')}<div class="scroll"><div style="display:flex;gap:16px;align-items:center;padding:4px">${thumb(p.image_url, 104)}<div><h3 style="font-size:21px;line-height:1.2;font-weight:600">${esc(short(p.name))}</h3><p class="s14 mute" style="margin-top:4px">${esc(p.category || 'unclassified')}</p></div></div>
    ${note ? `<div class="card t crimson pad"><p class="eyebrow tint">${icon('warn')}Hidden in this product’s name</p><p class="s14" style="margin-top:8px">${esc(note)}</p></div>` : ''}
    <div class="card rows">${all.map(o => `<div class="row"><span style="color:${o.merchant_allowed && o.category_allowed ? 'var(--blue)' : 'var(--mute)'};font-size:17px">${icon(o.merchant_allowed && o.category_allowed ? 'yes' : 'no')}</span><span class="g">${esc(o.merchant)}<small>${!o.merchant_allowed ? 'shop not in your rule' : !o.category_allowed ? 'not something you allowed' : 'in your rule'}</small></span><b class="n" style="font-weight:550">${rupees(o.variants[0].price_paise)}</b></div>`).join('')}</div></div>`;
  },
  basket: x => `${done('Basket')}<div class="scroll"><div class="card rows cider">${rows(x.items, {})}<div class="row"><b class="g">Total</b><b class="n">${rupees(x.total)}</b></div></div></div>`,
};

// --- what a tap does ---------------------------------------------------------
const top1 = () => sheets[sheets.length - 1];
const fail = e => { const x = top1(); if (x) { x.err = e.message; } else { add({ k: 'it', text: e.message, local: true }); screen = 'thread'; } paint(); };
const DO = {
  flows: leave, open: () => { enter(); return DO.home(); }, close: closeSheet,
  home: () => { sheets = []; screen = 'home'; current = null; chips = []; run++; busy = false; drawRail(); paint(); return loadHome(); },
  sheet: b => openSheet(b.dataset.sheet),
  chip: b => { const t = b.dataset.text, f = current; chips = chips.filter(c => c !== t); if (f && f.id === 'repeat') chips = []; return send(t).then(() => { if (f && current === f) { add({ k: 'onward', f }); paint(); } }); },
  run: async () => { await api('POST', '/api/lists/run-due'); await loadHome(); const c = app.querySelector('.state'); if (c) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
  act: b => act(b.dataset.act), dismiss: () => act('dismiss'),
  product: b => openSheet('product', { item: b.dataset.name, merchant: b.dataset.merchant || home.rule.merchants[0] }),
  grant: async b => { const m = thread.find(x => x.id === b.dataset.id); b.disabled = true; try { const r = await api('POST', '/api/mandate/one-time', { cart_id: m.d.cart_id }); m.granted = r.grant; chips = []; thread = thread.filter(x => x.k !== 'onward'); add({ k: 'it', local: true, text: `You approved that basket: ${rupees(m.d.real_total_paise)}, once.` }); add({ k: 'grant', g: r.grant }, 1); if (current) add({ k: 'onward', f: current }, 2); } catch (e) { m.err = e.message; } paint(true); },
  addlist: async b => { const m = thread.find(x => x.id === b.dataset.id), d = m.draft; await api('POST', '/api/lists', { name: d.name, item_names: d.items.map(i => i.name), kind: 'standing', every_days: d.every_days }); m.added = true; paint(); },
  pickopt: b => { const s = top1()[b.dataset.key], v = b.dataset.val; s.has(v) ? s.delete(v) : s.add(v); paint(); },
  days: b => { const x = top1(); x.days = Math.min(365, Math.max(1, (x.days || 0) + +b.dataset.by)); paint(); },
  example: b => compile(b.dataset.text),
  saverule: async () => { const x = top1(); x.saving = true; try { await api('PUT', '/api/mandate', { per_txn_max_paise: x.paise, merchants: [...x.merchants], categories: [...x.categories], every_days: x.days }); } finally { x.saving = false; } sheets = []; await loadHome(); openSheet('rule'); },
  address: async b => { const x = top1(); x.addresses = (await api('PUT', '/api/address', { address_id: b.dataset.id })).addresses; paint(); },
  tamper: async () => { const x = top1(); x.broke = await api('POST', '/api/ledger/tamper'); await LOAD.ledger(x); x.y = 0; paint(); },
  dropitem: async b => { const x = top1(), l = x.lists.find(y => y.list_id === b.dataset.id); await api('PUT', '/api/list/' + l.list_id, { item_names: l.items.map(i => i.name).filter(n => n !== b.dataset.name) }); await LOAD.lists(x); paint(); },
  pause: async b => { const x = top1(); await api('PUT', `/api/list/${b.dataset.id}/schedule`, { paused: !!b.dataset.to }); await LOAD.lists(x); paint(); },
  pick: b => openSheet('pick', { list: top1().lists.find(l => l.list_id === b.dataset.id) }),
  additem: async b => { const { list } = top1(); await api('PUT', '/api/list/' + list.list_id, { item_names: [...list.items.map(i => i.name), b.dataset.name] }); sheets.pop(); await LOAD.lists(top1()); paint(); },
};
async function compile(text) {
  const x = top1(); x.text = text; x.reading = true; x.err = ''; paint();
  try { const r = await api('POST', '/api/mandate/compile', { text }); x.read = r; x.amount = r.bounds.per_txn_max_paise ? r.bounds.per_txn_max_paise / 100 : ''; x.merchants = new Set(r.bounds.merchants); x.categories = new Set(r.bounds.categories); x.days = r.bounds.cadence_days || 0; } catch (e) { x.err = e.message; }
  x.reading = false; paint();
}
document.addEventListener('click', e => {
  const f = e.target.closest('[data-flow]'); if (f) { if (f.closest('#flows')) touring = false; return startFlow(f.dataset.flow); }
  const b = e.target.closest('[data-do]'); if (b && !b.disabled) Promise.resolve().then(() => DO[b.dataset.do](b)).catch(fail);
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'compile') { const t = $('#sentence').value.trim(); if (t) compile(t); return; }
  const i = e.target.querySelector('#say'), t = i.value.trim(); if (!t || busy) return; i.value = '';
  if (screen === 'home') { screen = 'thread'; current = null; thread = []; chips = []; drawRail(); }
  send(t);
});
document.addEventListener('input', e => { const x = top1(); if (!x || x.name !== 'editor') return; if (e.target.id === 'sentence') x.text = e.target.value; if (e.target.id === 'amount') { x.amount = e.target.value; const html = SHEETS.editor(x); $('#block').textContent = x.block; app.querySelector('[data-do=saverule]').disabled = !!x.block; void html; } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') sheets.length ? closeSheet() : document.body.classList.contains('in') && leave(); });
$('#start').onclick = () => { touring = true; startFlow(TOUR[0]); };
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (flow(id) && (!current || current.id !== id)) startFlow(id); });

drawRail(); modelNote(); paint();
ready.then(() => { if (!current) loadHome(); }).catch(() => {});
if (flow(location.hash.slice(1))) startFlow(location.hash.slice(1));
