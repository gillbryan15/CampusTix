/* CampusTix app logic
   Sections: icons, theme, data sync, modal/a11y helpers, participant views, organizer views, QR scanner. */

const $ = s => document.querySelector(s);
const KEY = 'campustix_profile', THEME_KEY = 'campustix_theme', API = 'api.php', FEE = 0.5;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* Curated banner gradients (soft, legible with white emblem & dark date badge) */
const G = [
  '#4f46e5, #818cf8',
  '#db2777, #f472b6',
  '#059669, #34d399',
  '#d97706, #fbbf24',
  '#0284c7, #38bdf8',
  '#7c3aed, #a78bfa'
];

/* Crisp inline vector icon helper (uniform 2px stroke, aria-hidden by default) */
const ICONS = {
  calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>',
  pin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
  compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  qr: '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  back: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  alert: '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>'
};
const ic = (name, size = 16) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

/* ---------- Theme Toggle ---------- */
function applyTheme(t) {
  if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
  else document.documentElement.removeAttribute('data-theme');
  const isDark = t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const btn = $('#theme-btn');
  if (btn) btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
}
applyTheme(localStorage.getItem(THEME_KEY));
$('#theme-btn').onclick = () => {
  const cur = document.documentElement.getAttribute('data-theme');
  const sysDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const next = cur ? (cur === 'dark' ? 'light' : 'dark') : (sysDark ? 'light' : 'dark');
  try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
  applyTheme(next);
};

/* ---------- Seed & Shared Data (synced with api.php) ---------- */
const seed = () => ({
  events: [
    { id: 'e1', title: 'UMS Fun Run 2026', date: '2026-11-14T06:30', venue: 'Dewan Besar Canselor', price: 12, cap: 200, emoji: '🏃', cats: [{ name: 'Group A', price: 12 }, { name: 'Group B', price: 15 }], desc: '5km campus run with Group A and Group B categories.' },
    { id: 'e2', title: 'Hackathon: Build for Sabah', date: '2026-11-21T09:00', venue: 'FKI Lab 3', price: 8, cap: 80, emoji: '💻', desc: '24-hour hackathon. Meals included.' },
    { id: 'e3', title: 'Malam Kebudayaan', date: '2026-11-28T20:00', venue: 'Panggung Auditorium', price: 5, cap: 300, emoji: '🎭', desc: 'Cultural night with performances from every college.' },
    { id: 'e4', title: 'Career Talk: Tech Industry', date: '2026-12-02T14:00', venue: 'Dewan Kuliah A', price: 0, cap: 150, emoji: '🎤', desc: 'Free talk with industry speakers.' },
    { id: 'e5', title: 'Charity Futsal Cup', date: '2026-12-06T08:00', venue: 'Gelanggang Futsal', price: 20, cap: 64, emoji: '⚽', cats: [{ name: 'Student', price: 20 }, { name: 'Staff', price: 30 }], desc: 'Team registration. All proceeds go to charity.' },
    { id: 'e6', title: 'Photography Workshop', date: '2026-12-12T10:00', venue: 'Studio Media', price: 15, cap: 40, emoji: '📷', desc: 'Hands-on workshop with a pro photographer.' }
  ],
  regs: [],
  profile: {}
});

let S = { events: [], regs: [], profile: {} }, server = { events: [], regs: [] }, pending = 0;
try { S.profile = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
const copy = o => JSON.parse(JSON.stringify(o));

function diff(c) {
  const old = new Map(server[c].map(x => [x.id, JSON.stringify(x)]));
  const now = new Set(S[c].map(x => x.id));
  return {
    upsert: S[c].filter(x => old.get(x.id) !== JSON.stringify(x)),
    delete: [...old.keys()].filter(id => !now.has(id))
  };
}
function adopt(d) { S.events = d.events; S.regs = d.regs; server = copy(d); }

async function save(extra) {
  try { localStorage.setItem(KEY, JSON.stringify(S.profile)); } catch (e) {}
  pending++;
  try {
    const r = await fetch(API, { method: 'POST', body: JSON.stringify({ events: diff('events'), regs: diff('regs'), ...extra }) });
    adopt(await r.json());
    pending--;
    return true;
  } catch (e) {
    pending--;
    toast('Cannot reach the server. Changes kept locally.');
    return false;
  }
}

let shownTicket = null;
async function poll() {
  if (pending) return;
  try {
    const d = await (await fetch(API)).json();
    if (JSON.stringify([d.events, d.regs]) !== JSON.stringify([server.events, server.regs])) {
      adopt(d);
      render(true);
      if (shownTicket) {
        const t = S.regs.find(x => x.id === shownTicket);
        if (t && t.in) checkedInView(t);
      }
    }
  } catch (e) {}
}

async function init() {
  try {
    const d = await (await fetch(API)).json();
    adopt(d);
    if (!d.init) { S.events = seed().events; await save({ init: true }); }
  } catch (e) {
    S.events = seed().events;
    toast('Offline preview mode — open through XAMPP to sync');
  }
  render();
  setInterval(poll, 2000);
}

/* ---------- State & Formatting Helpers ---------- */
let role = 'p', tab = 'browse', q = '', priceFilter = 'all', view = null;
let sq = '', F = { cat: 'all', st: 'all', sort: 'name', group: true };

const fmt = d => new Date(d).toLocaleString('en-MY', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const fmtTime = d => new Date(d).toLocaleTimeString('en-MY', { hour: 'numeric', minute: '2-digit' });
const dateParts = d => {
  const dt = new Date(d);
  return isNaN(dt) ? { day: '—', mon: '' } : { day: dt.getDate(), mon: dt.toLocaleString('en-MY', { month: 'short' }) };
};
const rm = n => Number(n) > 0 ? 'RM ' + Number(n).toFixed(2) : 'Free';
const rmMoney = n => 'RM ' + (Number(n) || 0).toFixed(2);
const left = e => Math.max(0, e.cap - S.regs.filter(r => r.eid === e.id).length);
const ev = id => S.events.find(e => e.id === id);
const catsOf = e => e.cats && e.cats.length ? e.cats : [{ name: 'General', price: e.price || 0 }];
const rc = r => r.cat || 'General';
function priceLabel(e) {
  const p = catsOf(e).map(c => Number(c.price) || 0), lo = Math.min(...p);
  return Math.max(...p) === lo ? rm(lo) : 'From ' + rm(lo);
}

/* ---------- Toast (aria-live, non-focus-stealing, cancellable) ---------- */
let toastTimer = 0;
function toast(t) {
  const x = $('#toast');
  x.textContent = t;
  x.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => x.classList.remove('on'), 3200);
}

/* ---------- Accessible Modal & Focus Management ---------- */
let lastFocus = null;
function open(h, labelledBy) {
  const ov = $('#ov'), md = $('#md');
  if (!ov.classList.contains('on')) lastFocus = document.activeElement;
  md.innerHTML = h;
  if (labelledBy) md.setAttribute('aria-labelledby', labelledBy);
  else md.removeAttribute('aria-labelledby');
  ov.classList.add('on');
  ov.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';

  document.querySelectorAll('[data-qr]').forEach(el => {
    el.innerHTML = '';
    if (typeof QRCode !== 'undefined') {
      new QRCode(el, { text: el.dataset.qr, width: 224, height: 224, colorDark: '#0f172a', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
    }
  });

  const firstInput = md.querySelector('input:not([type="hidden"]), select, textarea, button:not(.modal-close)');
  requestAnimationFrame(() => (firstInput || md).focus());
}

function closeModal() {
  shownTicket = null;
  stopCam();
  const ov = $('#ov');
  ov.classList.remove('on');
  ov.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  if (lastFocus && typeof lastFocus.focus === 'function' && document.contains(lastFocus)) {
    lastFocus.focus();
  }
  lastFocus = null;
}

$('#ov').onclick = e => { if (e.target.id === 'ov') closeModal(); };
document.addEventListener('keydown', e => {
  const ov = $('#ov');
  if (!ov.classList.contains('on')) return;
  if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
  if (e.key === 'Tab') {
    const focusables = [...$('#md').querySelectorAll('button:not(:disabled), input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')];
    if (!focusables.length) return;
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

function modalHeader(title, subtitle, id = 'modal-title') {
  return `<div class="modal-head"><div><h2 id="${id}">${title}</h2>${subtitle ? `<div class="mut" style="margin-top:3px">${subtitle}</div>` : ''}</div><button type="button" class="modal-close" onclick="closeModal()" aria-label="Close dialog">${ic('x', 18)}</button></div>`;
}

/* ---------- Role Switcher & Navigation ---------- */
function setRole(next) {
  role = next;
  tab = next === 'p' ? 'browse' : 'dash';
  view = null;
  $('#rp').className = next === 'p' ? 'on' : '';
  $('#rp').setAttribute('aria-pressed', String(next === 'p'));
  $('#ro').className = next === 'o' ? 'on' : '';
  $('#ro').setAttribute('aria-pressed', String(next === 'o'));
  render();
}
$('#rp').onclick = () => setRole('p');
$('#ro').onclick = () => setRole('o');

function myTicketsList() {
  const m = (S.profile.matric || '').toUpperCase();
  return m ? S.regs.filter(r => r.matric === m) : [];
}

function render(fromPoll = false) {
  // Preserve focused search input during background polling
  const activeId = fromPoll && document.activeElement ? document.activeElement.id : null;
  const selStart = activeId && document.activeElement.selectionStart;

  const ticketCount = myTicketsList().length;
  const T = role === 'p'
    ? [['browse', 'Browse events', 'compass', S.events.length], ['tickets', 'My tickets', 'ticket', ticketCount]]
    : [['dash', 'My events', 'calendar', S.events.length]];

  $('#tabs').innerHTML = T.map(([k, l, icon, count]) =>
    `<button type="button" class="tab ${tab === k ? 'on' : ''}" aria-current="${tab === k ? 'page' : 'false'}" onclick="tab='${k}';view=null;render()">${ic(icon, 16)}<span>${l}</span><span class="tab-count">${count}</span></button>`
  ).join('');

  $('#main').innerHTML = role === 'p'
    ? (tab === 'browse' ? browse() : tickets())
    : (view ? detail() : dash());

  if (activeId) {
    const el = document.getElementById(activeId);
    if (el) {
      el.focus();
      if (typeof selStart === 'number' && el.setSelectionRange) el.setSelectionRange(selStart, selStart);
    }
  }
}

/* =========================================================
   PARTICIPANT SCREENS
   ========================================================= */
function filteredEvents() {
  return S.events.filter(e => {
    const matchQ = (e.title + ' ' + e.venue + ' ' + (e.desc || '')).toLowerCase().includes(q.toLowerCase());
    if (!matchQ) return false;
    const minP = Math.min(...catsOf(e).map(c => Number(c.price) || 0));
    if (priceFilter === 'free') return minP === 0;
    if (priceFilter === 'paid') return minP > 0;
    if (priceFilter === 'open') return left(e) > 0;
    return true;
  });
}

function browseListHtml() {
  const L = filteredEvents();
  if (!L.length) {
    return `<div class="empty">
      <div class="empty-ic">${ic('search', 24)}</div>
      <h3>No matching events</h3>
      <p>Try a different keyword or reset your filters to explore all campus events.</p>
      ${(q || priceFilter !== 'all') ? `<button type="button" class="btn ghost sm" onclick="q='';priceFilter='all';render()">Reset filters</button>` : ''}
    </div>`;
  }
  return `<div class="grid">${L.map(card).join('')}</div>`;
}

function updateBrowseSearch(val) {
  q = val;
  const list = $('#browse-list');
  if (list) list.innerHTML = browseListHtml();
  const clr = $('#browse-clear');
  if (clr) clr.hidden = !q;
}

function browse() {
  const filters = [['all', 'All events'], ['open', 'Available'], ['free', 'Free'], ['paid', 'Paid']];
  return `
    <section class="page-head">
      <div>
        <h1>Discover Campus Events</h1>
        <p>Reserve your spot in seconds and get an instant QR pass for urusetia check-in.</p>
      </div>
    </section>
    <div class="toolbar">
      <div class="search-wrap">
        <span class="search-ic">${ic('search', 18)}</span>
        <input id="browse-q" type="search" placeholder="Search by event name, venue, or keyword…" aria-label="Search campus events" value="${esc(q)}" oninput="updateBrowseSearch(this.value)">
        <button id="browse-clear" type="button" class="search-clear" aria-label="Clear search" ${q ? '' : 'hidden'} onclick="updateBrowseSearch('');$('#browse-q').value='';$('#browse-q').focus()">${ic('x', 16)}</button>
      </div>
      <div class="chip-row" role="group" aria-label="Filter events">
        ${filters.map(([k, l]) => `<button type="button" class="chip ${priceFilter === k ? 'on' : ''}" aria-pressed="${priceFilter === k}" onclick="priceFilter='${k}';render()">${l}</button>`).join('')}
      </div>
    </div>
    <div id="browse-list">${browseListHtml()}</div>`;
}

function card(e) {
  const i = Math.max(0, S.events.indexOf(e));
  const regCount = S.regs.filter(r => r.eid === e.id).length;
  const n = Math.max(0, e.cap - regCount);
  const pct = Math.min(100, Math.round((regCount / Math.max(1, e.cap)) * 100));
  const dp = dateParts(e.date);
  const isFree = Math.min(...catsOf(e).map(c => Number(c.price) || 0)) === 0 && Math.max(...catsOf(e).map(c => Number(c.price) || 0)) === 0;
  const lowSpots = n > 0 && (n <= 10 || pct >= 85);

  const statusBadge = n <= 0
    ? `<span class="pill solid-danger">Sold out</span>`
    : (lowSpots ? `<span class="pill solid-warn">${n} spots left</span>` : `<span class="pill solid-dark">${n} left</span>`);

  return `<article class="card interactive">
    <div class="banner" style="background:linear-gradient(135deg, ${G[i % G.length]})">
      <div class="banner-date" aria-hidden="true"><strong>${dp.day}</strong><span>${esc(dp.mon)}</span></div>
      <div class="banner-status">${statusBadge}</div>
      <div class="banner-emblem" aria-hidden="true">${esc(e.emoji)}</div>
    </div>
    <div class="cb">
      <h2>${esc(e.title)}</h2>
      <div class="meta-list">
        <div class="meta-item">${ic('calendar', 15)}<span>${fmt(e.date)}</span></div>
        <div class="meta-item">${ic('pin', 15)}<span>${esc(e.venue)}</span></div>
      </div>
      ${e.desc ? `<p class="desc">${esc(e.desc)}</p>` : ''}
      ${catsOf(e).length > 1 ? `<div class="cat-tags">${catsOf(e).map(c => `<span class="cat-tag">${esc(c.name)} · ${rm(c.price)}</span>`).join('')}</div>` : ''}
      <div class="cap-block">
        <div class="cap-head"><span>Availability</span><strong>${regCount} / ${e.cap} joined</strong></div>
        <div class="progress" aria-hidden="true"><div class="progress-fill ${n <= 0 ? 'full' : (lowSpots ? 'warn' : '')}" style="width:${pct}%"></div></div>
      </div>
      <div class="row card-foot">
        <div class="price-wrap">
          <span class="price-sub">${catsOf(e).length > 1 ? 'Starting at' : 'Ticket'}</span>
          <span class="price ${isFree ? 'free' : ''}">${priceLabel(e)}</span>
        </div>
        <button type="button" class="btn sm" ${n <= 0 ? 'disabled' : ''} onclick="reg('${e.id}')">${n <= 0 ? 'Sold out' : 'Register'}</button>
      </div>
    </div>
  </article>`;
}

/* ---------- Participant Registration Modal ---------- */
let selectedCat = 0;

function reg(id) {
  const e = ev(id), p = S.profile, cs = catsOf(e);
  selectedCat = 0;
  open(`
    ${modalHeader(esc(e.title), `${fmt(e.date)} · ${esc(e.venue)}`)}
    <form id="reg-form" novalidate onsubmit="event.preventDefault();pay('${id}')">
      ${cs.length > 1 ? `
        <div class="field">
          <label id="cat-lbl">Choose category<span class="req">*</span></label>
          <div class="cat-grid" role="radiogroup" aria-labelledby="cat-lbl">
            ${cs.map((c, i) => `
              <button type="button" class="cat-opt ${i === 0 ? 'on' : ''}" role="radio" aria-checked="${i === 0}" data-cat="${i}" onclick="pickCat('${id}', ${i})">
                <span class="cat-opt-name">${esc(c.name)}</span>
                <span class="cat-opt-price">${rm(c.price)}</span>
              </button>`).join('')}
          </div>
        </div>` : ''}

      <div class="field">
        <label for="f_n">Full name<span class="req">*</span></label>
        <input id="f_n" name="name" autocomplete="name" value="${esc(p.name)}" placeholder="e.g. Aisyah binti Ahmad" aria-describedby="err_n" oninput="clearFieldErr('f_n')">
        <div id="err_n" class="field-err" role="alert"></div>
      </div>

      <div class="two">
        <div class="field">
          <label for="f_m">Matric number<span class="req">*</span></label>
          <input id="f_m" name="matric" value="${esc(p.matric)}" placeholder="BI2312345" aria-describedby="err_m" oninput="clearFieldErr('f_m')">
          <div id="err_m" class="field-err" role="alert"></div>
        </div>
        <div class="field">
          <label for="f_p">Phone number<span class="req">*</span></label>
          <input id="f_p" name="tel" type="tel" autocomplete="tel" value="${esc(p.phone)}" placeholder="012-3456789" aria-describedby="err_p" oninput="clearFieldErr('f_p')">
          <div id="err_p" class="field-err" role="alert"></div>
        </div>
      </div>

      <div class="field">
        <label for="f_e">Email address<span class="req">*</span></label>
        <input id="f_e" name="email" type="email" autocomplete="email" value="${esc(p.email)}" placeholder="name@student.ums.edu.my" aria-describedby="err_e" oninput="clearFieldErr('f_e')">
        <div id="err_e" class="field-err" role="alert"></div>
      </div>

      <div id="pr" class="summary-box"></div>
      <div id="form-err" class="form-alert" role="alert"></div>

      <div class="row" style="margin-top:16px">
        <button type="button" class="btn ghost" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn" id="pb"></button>
      </div>
    </form>
  `, 'modal-title');
  priceUpdate(id);
}

function pickCat(id, idx) {
  selectedCat = idx;
  document.querySelectorAll('.cat-opt').forEach(b => {
    const on = Number(b.dataset.cat) === idx;
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', String(on));
  });
  priceUpdate(id);
}

function priceUpdate(id) {
  const c = catsOf(ev(id))[selectedCat] || catsOf(ev(id))[0];
  const price = Number(c.price) || 0;
  $('#pr').innerHTML = price
    ? `<div class="summary-row"><span>${esc(c.name)} ticket</span><span>${rm(price)}</span></div>
       <div class="summary-row"><span>Platform fee</span><span>${rm(FEE)}</span></div>
       <div class="summary-row total"><span>Total due</span><span>${rm(price + FEE)}</span></div>`
    : `<div class="summary-row total"><span>${esc(c.name)} ticket</span><span style="color:var(--ok)">Free</span></div>`;
  $('#pb').textContent = price ? 'Pay ' + rm(price + FEE) : 'Get free ticket';
}

function setFieldErr(id, msg) {
  const el = $('#' + id), err = $('#err_' + id.split('_')[1]);
  if (el) el.setAttribute('aria-invalid', msg ? 'true' : 'false');
  if (err) err.textContent = msg || '';
}
function clearFieldErr(id) {
  setFieldErr(id, '');
  const fe = $('#form-err');
  if (fe) fe.textContent = '';
}

function pay(id) {
  const e = ev(id), c = catsOf(e)[selectedCat] || catsOf(e)[0];
  const v = k => $('#f_' + k).value.trim();
  const p = { name: v('n'), matric: v('m').replace(/\s+/g, '').toUpperCase(), phone: v('p'), email: v('e') };

  let firstBad = null;
  const fail = (fid, msg) => { setFieldErr(fid, msg); if (!firstBad) firstBad = fid; };

  setFieldErr('f_n', ''); setFieldErr('f_m', ''); setFieldErr('f_p', ''); setFieldErr('f_e', '');
  $('#form-err').textContent = '';

  if (!p.name) fail('f_n', 'Enter your full name.');
  if (!p.matric) fail('f_m', 'Enter your matric number.');
  if (!p.phone) fail('f_p', 'Enter your phone number.');
  else if (!/^[0-9+\-() ]{9,16}$/.test(p.phone)) fail('f_p', 'Use 9–15 digits (e.g. 012-3456789).');
  if (!p.email) fail('f_e', 'Enter your email address.');
  else if (!/^\S+@\S+\.\S+$/.test(p.email)) fail('f_e', 'Enter a valid email address.');

  if (firstBad) { $('#' + firstBad).focus(); return; }

  if (S.regs.some(r => r.eid === id && r.matric === p.matric)) {
    $('#form-err').innerHTML = `${ic('alert', 16)}<span>Matric number ${esc(p.matric)} is already registered for this event.</span>`;
    return;
  }
  if (left(e) <= 0) {
    $('#form-err').innerHTML = `${ic('alert', 16)}<span>Sorry, this event just sold out.</span>`;
    return;
  }

  S.profile = p;
  open(`<div class="c" style="padding:18px 0"><div class="spin" aria-hidden="true"></div><h2 id="modal-title">${c.price ? 'Processing payment…' : 'Issuing your ticket…'}</h2><p class="mut" style="margin:6px 0 0">Generating your QR pass for ${esc(e.title)}.</p></div>`, 'modal-title');

  setTimeout(async () => {
    const r = {
      ...p,
      id: 'r' + Date.now() + Math.random().toString(36).slice(2, 5),
      eid: id,
      code: 'CT-' + id.toUpperCase() + '-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
      cat: c.name,
      price: Number(c.price) || 0,
      paid: c.price ? Number(c.price) + FEE : 0,
      at: Date.now(),
      in: null
    };
    S.regs.push(r);
    await save();
    done(r, true);
  }, 1100);
}

function copyCode(code) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(code).then(() => toast('Ticket code copied')).catch(() => toast(code));
  } else {
    toast(code);
  }
}

function done(r, anim) {
  if (!r) return;
  const e = ev(r.eid) || { title: 'Event' };
  if (r.in && !anim) return checkedInView(r);
  shownTicket = r.id;
  open(`
    <div class="c ${anim ? 'pop' : ''}">
      ${anim
        ? `<svg class="chk" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="25"/><path d="M14 27l8 8 16-17"/></svg>
           <h2 id="modal-title">${r.paid ? 'Payment Completed' : 'Registration Confirmed'}</h2>
           <div class="mut" style="margin-top:4px">Show this QR pass at the urusetia check-in desk.</div>`
        : `${modalHeader(esc(e.title), 'Show this QR pass at the urusetia check-in desk.')}`}
      <div class="qr-pass">
        <div class="qr" data-qr="${esc(r.code)}" aria-label="QR code for ticket ${esc(r.code)}"></div>
        <strong style="font-size:16px">${esc(r.name)}</strong>
        <div class="mut">${esc(r.matric)} · <span class="pill brand">${esc(rc(r))}</span></div>
        <button type="button" class="code-copy" onclick="copyCode('${esc(r.code)}')" title="Copy ticket code">
          <span>${esc(r.code)}</span>${ic('copy', 14)}
        </button>
        <div class="mut" style="font-size:12px">Waiting for scan — this screen updates automatically once checked in.</div>
      </div>
      <div class="row" style="justify-content:center">
        <button type="button" class="btn" onclick="closeModal();tab='tickets';render()">${anim ? 'View my tickets' : 'Done'}</button>
      </div>
    </div>
  `, 'modal-title');
  render();
}

function lookupMatric() {
  const val = ($('#lookup-m')?.value || '').trim().replace(/\s+/g, '').toUpperCase();
  S.profile = { ...S.profile, matric: val };
  try { localStorage.setItem(KEY, JSON.stringify(S.profile)); } catch (e) {}
  render();
  if (val) toast(`Showing tickets for ${val}`);
}

function tickets() {
  const m = (S.profile.matric || '').toUpperCase();
  const L = myTicketsList();

  const header = `
    <section class="page-head">
      <div>
        <h1>My Tickets</h1>
        <p>Access your QR passes anytime. Passes update live the moment organizers scan you in.</p>
      </div>
    </section>
    <div class="lookup-bar">
      <div>
        <strong style="font-size:14px">${m ? `Showing passes for <span class="mono">${esc(m)}</span>` : 'Find your passes'}</strong>
        <div class="mut" style="font-size:12.5px">Enter your matric number to retrieve registrations on this device.</div>
      </div>
      <form class="lookup-form" onsubmit="event.preventDefault();lookupMatric()">
        <input id="lookup-m" placeholder="e.g. BI2312345" aria-label="Matric number" value="${esc(m)}">
        <button type="submit" class="btn ghost sm">Load</button>
      </form>
    </div>`;

  if (!L.length) {
    return header + `<div class="empty">
      <div class="empty-ic">${ic('ticket', 24)}</div>
      <h3>${m ? `No tickets found for ${esc(m)}` : 'No tickets yet'}</h3>
      <p>Register for any upcoming campus event to receive an instant QR entry pass.</p>
      <button type="button" class="btn sm" onclick="tab='browse';render()">Browse events</button>
    </div>`;
  }

  return header + `<div class="grid">${L.map(r => {
    const e = ev(r.eid) || { title: 'Event removed', date: r.at, venue: '—' };
    return `<article class="ticket-card">
      <div class="ticket-top">
        <div class="ticket-head">
          <h2 style="margin:0;font-size:17px">${esc(e.title)}</h2>
          <span class="pill ${r.in ? 'ok' : 'brand'}">${r.in ? ic('check', 13) + ' Checked in' : ic('qr', 13) + ' Ready'}</span>
        </div>
        <div class="meta-list">
          <div class="meta-item">${ic('calendar', 15)}<span>${fmt(e.date)}</span></div>
          <div class="meta-item">${ic('pin', 15)}<span>${esc(e.venue)}</span></div>
        </div>
      </div>
      <div class="ticket-divider" aria-hidden="true"></div>
      <div class="ticket-bottom">
        <div class="ticket-meta">
          <span class="pill">${esc(rc(r))}</span>
          <span class="mono mut" style="margin-top:4px">${esc(r.code)}</span>
        </div>
        <button type="button" class="btn sm" onclick="done(S.regs.find(x=>x.id==='${r.id}'),false)">${ic('qr', 16)}<span>${r.in ? 'View receipt' : 'Show QR'}</span></button>
      </div>
    </article>`;
  }).join('')}</div>`;
}

/* =========================================================
   ORGANIZER SCREENS
   ========================================================= */
function dash() {
  const totalRegs = S.regs.length;
  const totalIn = S.regs.filter(r => r.in).length;
  const rate = totalRegs ? Math.round((totalIn / totalRegs) * 100) : 0;

  return `
    <section class="page-head">
      <div>
        <h1>Organizer Workspace</h1>
        <p>Create events, manage ticket categories, and run fast QR check-ins at the door.</p>
      </div>
      <button type="button" class="btn" onclick="eventForm()">${ic('plus', 18)}<span>Create event</span></button>
    </section>

    <div class="stats">
      <div class="stat"><div class="stat-top"><span>Active events</span><span class="stat-ic">${ic('calendar', 16)}</span></div><b>${S.events.length}</b></div>
      <div class="stat"><div class="stat-top"><span>Total registered</span><span class="stat-ic">${ic('users', 16)}</span></div><b>${totalRegs}</b></div>
      <div class="stat"><div class="stat-top"><span>Checked in</span><span class="stat-ic ok">${ic('check', 16)}</span></div><b>${totalIn}</b></div>
      <div class="stat"><div class="stat-top"><span>Attendance rate</span><span class="stat-ic warn">${ic('clock', 16)}</span></div><b>${rate}%</b></div>
    </div>

    ${S.events.length ? `<div class="grid">${S.events.map(e => {
      const R = S.regs.filter(r => r.eid === e.id);
      const A = R.filter(r => r.in).length;
      const fillPct = Math.min(100, Math.round((R.length / Math.max(1, e.cap)) * 100));
      return `<article class="card">
        <div class="cb">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
            <h2 style="display:flex;align-items:center;gap:8px"><span aria-hidden="true">${esc(e.emoji)}</span><span>${esc(e.title)}</span></h2>
            <span class="pill brand">${priceLabel(e)}</span>
          </div>
          <div class="meta-list">
            <div class="meta-item">${ic('calendar', 15)}<span>${fmt(e.date)}</span></div>
            <div class="meta-item">${ic('pin', 15)}<span>${esc(e.venue)}</span></div>
          </div>
          <div class="cap-block">
            <div class="cap-head"><span>${R.length}/${e.cap} registered</span><strong>${A} checked in</strong></div>
            <div class="progress" aria-hidden="true"><div class="progress-fill ${fillPct >= 100 ? 'full' : ''}" style="width:${fillPct}%"></div></div>
          </div>
          <div class="row card-foot">
            <button type="button" class="btn sm" onclick="view='${e.id}';sq='';F={cat:'all',st:'all',sort:'name',group:true};render()">${ic('users', 15)}<span>Manage &amp; Scan</span></button>
            <div style="display:flex;gap:6px">
              <button type="button" class="btn ghost sm" onclick="eventForm('${e.id}')">${ic('edit', 14)}<span>Edit</span></button>
              <button type="button" class="btn ghost sm red" onclick="confirmDelete('${e.id}')" aria-label="Delete ${esc(e.title)}">${ic('trash', 14)}</button>
            </div>
          </div>
        </div>
      </article>`;
    }).join('')}</div>` : `<div class="empty">
      <div class="empty-ic">${ic('calendar', 24)}</div>
      <h3>No events created yet</h3>
      <p>Launch your first campus event to start collecting registrations and scanning QR passes.</p>
      <button type="button" class="btn sm" onclick="eventForm()">${ic('plus', 16)}<span>Create event</span></button>
    </div>`}`;
}

function catRow(c) {
  return `<div class="cat-editor-row">
    <input class="c_n" placeholder="e.g. Group A" aria-label="Category name" value="${esc(c.name)}">
    <input class="c_p" type="number" min="0" step="0.5" placeholder="RM" aria-label="Price in RM" value="${c.price}">
    <button type="button" class="btn ghost sm red" onclick="this.parentNode.remove()" aria-label="Remove category">${ic('x', 15)}</button>
  </div>`;
}
function addCat() { $('#cats').insertAdjacentHTML('beforeend', catRow({ name: '', price: 0 })); }

function eventForm(id) {
  const e = id ? ev(id) : { title: '', date: '', venue: '', cap: 100, emoji: '🎉', desc: '' };
  const cs = id ? catsOf(e) : [{ name: 'General', price: 0 }];
  open(`
    ${modalHeader(id ? 'Edit event' : 'Create new event', 'Set event details, capacity, and pricing tiers.')}
    <form novalidate onsubmit="event.preventDefault();saveEv('${id || ''}')">
      <div class="field">
        <label for="g_t">Event title<span class="req">*</span></label>
        <input id="g_t" value="${esc(e.title)}" placeholder="e.g. UMS Fun Run 2026">
      </div>
      <div class="two">
        <div class="field">
          <label for="g_d">Date &amp; time<span class="req">*</span></label>
          <input id="g_d" type="datetime-local" value="${esc(e.date)}">
        </div>
        <div class="field">
          <label for="g_x">Cover badge icon</label>
          <input id="g_x" value="${esc(e.emoji)}" maxlength="2">
        </div>
      </div>
      <div class="two">
        <div class="field">
          <label for="g_v">Venue<span class="req">*</span></label>
          <input id="g_v" value="${esc(e.venue)}" placeholder="e.g. Dewan Besar Canselor">
        </div>
        <div class="field">
          <label for="g_c">Total capacity<span class="req">*</span></label>
          <input id="g_c" type="number" min="1" value="${e.cap}">
        </div>
      </div>
      <div class="field">
        <label>Ticket categories &amp; prices (RM, 0 = free)<span class="req">*</span></label>
        <div class="hint" style="margin:0 0 8px">Add groups (Group A / Group B) or pricing tiers (Student / Staff).</div>
        <div id="cats">${cs.map(catRow).join('')}</div>
        <button type="button" class="btn ghost sm" onclick="addCat()">${ic('plus', 15)}<span>Add category</span></button>
      </div>
      <div class="field">
        <label for="g_s">Description</label>
        <textarea id="g_s" rows="3" placeholder="Brief summary for participants…">${esc(e.desc)}</textarea>
      </div>
      <div id="ev-err" class="form-alert" role="alert"></div>
      <div class="row" style="margin-top:16px">
        <button type="button" class="btn ghost" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn">Save event</button>
      </div>
    </form>
  `, 'modal-title');
}

function saveEv(id) {
  const v = k => $('#g_' + k).value.trim();
  const showErr = m => { $('#ev-err').innerHTML = `${ic('alert', 16)}<span>${esc(m)}</span>`; };
  const cats = [...document.querySelectorAll('#cats > .cat-editor-row')].map(d => ({
    name: d.querySelector('.c_n').value.trim(),
    price: Math.max(0, +d.querySelector('.c_p').value || 0)
  }));
  const o = {
    title: v('t'),
    date: v('d'),
    venue: v('v'),
    cap: Math.max(1, +v('c') || 1),
    emoji: v('x') || '🎉',
    desc: v('s'),
    cats,
    price: cats.length ? Math.min(...cats.map(c => c.price)) : 0
  };
  if (!o.title || !o.date || !o.venue) return showErr('Title, date & time, and venue are required.');
  if (!cats.length || cats.some(c => !c.name)) return showErr('Add at least one category and give every category a name.');
  if (new Set(cats.map(c => c.name.toLowerCase())).size < cats.length) return showErr('Category names must be unique.');

  if (id) Object.assign(ev(id), o);
  else S.events.push({ id: 'e' + Date.now() + Math.random().toString(36).slice(2, 5), ...o });

  save();
  closeModal();
  render();
  toast(id ? 'Event updated' : 'Event created');
}

function confirmDelete(id) {
  const e = ev(id);
  if (!e) return;
  const regCount = S.regs.filter(r => r.eid === id).length;
  open(`
    ${modalHeader('Delete event?', 'This action cannot be undone.')}
    <p style="margin:14px 0 0;color:var(--tx-secondary)">
      You are about to permanently delete <strong>${esc(e.title)}</strong>${regCount ? ` along with its <strong>${regCount}</strong> participant registration${regCount > 1 ? 's' : ''}` : ''}.
    </p>
    <div class="row" style="margin-top:20px">
      <button type="button" class="btn ghost" onclick="closeModal()">Cancel</button>
      <button type="button" class="btn danger" onclick="del('${id}')">${ic('trash', 16)}<span>Delete event</span></button>
    </div>
  `, 'modal-title');
}

function del(id) {
  S.events = S.events.filter(e => e.id !== id);
  S.regs = S.regs.filter(r => r.eid !== id);
  closeModal();
  save();
  render();
  toast('Event deleted');
}

/* ---------- Organizer: Event Detail, Attendance, Filters ---------- */
const SORTS = {
  name: ['Name A–Z', (a, b) => a.name.localeCompare(b.name)],
  namez: ['Name Z–A', (a, b) => b.name.localeCompare(a.name)],
  matric: ['Matric number', (a, b) => a.matric.localeCompare(b.matric)],
  time: ['Latest check-in', (a, b) => (b.in || 0) - (a.in || 0)],
  reg: ['Registration time', (a, b) => a.at - b.at]
};

function visible(e) {
  return S.regs
    .filter(r =>
      r.eid === e.id &&
      (r.name + ' ' + r.matric + ' ' + r.phone).toLowerCase().includes(sq.toLowerCase()) &&
      (F.cat === 'all' || rc(r) === F.cat) &&
      (F.st === 'all' || (F.st === 'in') === !!r.in)
    )
    .sort(SORTS[F.sort][1]);
}

function table(L, showGroup) {
  if (!L.length) {
    return `<div class="empty" style="padding:32px 16px">
      <div class="empty-ic">${ic('users', 22)}</div>
      <h3>No participants match</h3>
      <p>Try clearing your search or adjusting the filters above.</p>
    </div>`;
  }
  return `<div class="tw"><table>
    <thead><tr><th>Participant</th><th>Matric</th>${showGroup ? '<th>Group</th>' : ''}<th>Phone</th><th>Attendance</th><th style="text-align:right">Action</th></tr></thead>
    <tbody>${L.map(r => `<tr>
      <td><div class="td-name">${esc(r.name)}</div><div class="td-sub">${esc(r.email)}</div></td>
      <td class="mono">${esc(r.matric)}</td>
      ${showGroup ? `<td><span class="cat-tag">${esc(rc(r))}</span></td>` : ''}
      <td class="mono">${esc(r.phone)}</td>
      <td><span class="pill ${r.in ? 'ok' : ''}">${r.in ? ic('check', 13) + ' Hadir ' + fmtTime(r.in) : ic('clock', 13) + ' Not yet in'}</span></td>
      <td style="text-align:right"><button type="button" class="btn ${r.in ? 'ghost' : 'soft'} sm" onclick="tog('${r.id}')">${r.in ? 'Undo' : 'Check in'}</button></td>
    </tr>`).join('')}</tbody>
  </table></div>`;
}

function detailBodyHtml(e) {
  const all = S.regs.filter(r => r.eid === e.id);
  const L = visible(e);
  const names = [...new Set([...catsOf(e).map(c => c.name), ...all.map(rc)])];
  const noFilter = F.cat === 'all' && !sq && F.st === 'all';
  if (F.group && names.length > 1) {
    const groups = names.map(n => {
      const g = L.filter(r => rc(r) === n), ga = all.filter(r => rc(r) === n);
      return (g.length || noFilter)
        ? `<div class="grp"><h3>${esc(n)}</h3><span class="pill">${ga.filter(r => r.in).length} / ${ga.length} attended</span></div>${table(g, false)}`
        : '';
    }).join('');
    return groups || table([], false);
  }
  return table(L, names.length > 1);
}

function updatePartSearch(val) {
  sq = val;
  const e = ev(view);
  const box = $('#part-list');
  if (e && box) box.innerHTML = detailBodyHtml(e);
  const clr = $('#part-clear');
  if (clr) clr.hidden = !sq;
}

function detail() {
  const e = ev(view);
  if (!e) { view = null; return dash(); }
  const all = S.regs.filter(r => r.eid === e.id);
  const A = all.filter(r => r.in).length;
  const sales = all.reduce((s, r) => s + (r.paid ? (r.price ?? e.price) : 0), 0);
  const names = [...new Set([...catsOf(e).map(c => c.name), ...all.map(rc)])];
  const sel = (k, label, opts) => `<select aria-label="${label}" onchange="F.${k}=this.value;render()">${opts.map(([v, l]) => `<option value="${esc(v)}" ${F[k] === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;

  return `
    <div style="margin-bottom:14px">
      <button type="button" class="btn ghost sm" onclick="view=null;render()">${ic('back', 16)}<span>All events</span></button>
    </div>

    <section class="page-head">
      <div>
        <h1><span aria-hidden="true">${esc(e.emoji)}</span> ${esc(e.title)}</h1>
        <p>${fmt(e.date)} · ${esc(e.venue)}</p>
      </div>
      <button type="button" class="btn ghost sm" onclick="csv()">${ic('download', 16)}<span>Export CSV</span></button>
    </section>

    <div class="stats">
      <div class="stat"><div class="stat-top"><span>Registered</span><span class="stat-ic">${ic('users', 16)}</span></div><b>${all.length} <span class="mut" style="font-size:14px;font-weight:600">/ ${e.cap}</span></b></div>
      <div class="stat"><div class="stat-top"><span>Attended</span><span class="stat-ic ok">${ic('check', 16)}</span></div><b>${A}</b></div>
      <div class="stat"><div class="stat-top"><span>Not yet in</span><span class="stat-ic warn">${ic('clock', 16)}</span></div><b>${all.length - A}</b></div>
      <div class="stat"><div class="stat-top"><span>Ticket sales</span><span class="stat-ic">${ic('wallet', 16)}</span></div><b>${rmMoney(sales)}</b></div>
    </div>

    <section class="panel" aria-label="Check-in station">
      <h2 class="panel-title">${ic('qr', 18)}<span>Check-in Station</span></h2>
      <div class="checkin-grid">
        <button type="button" class="btn" onclick="cam()">${ic('camera', 17)}<span>Scan QR camera</span></button>
        <label class="btn ghost" style="margin:0;cursor:pointer">
          ${ic('upload', 16)}<span>Upload QR photo</span>
          <input type="file" accept="image/*" capture="environment" hidden onchange="fromImg(this)">
        </label>
        <form class="manual-code" onsubmit="event.preventDefault();scan()">
          <input id="scan" placeholder="Or enter ticket code (CT-…)" aria-label="Ticket code">
          <button type="submit" class="btn soft">Check in</button>
        </form>
      </div>
    </section>

    <div class="bar">
      <div class="search-wrap">
        <span class="search-ic">${ic('search', 17)}</span>
        <input id="part-q" type="search" placeholder="Search name, matric or phone…" aria-label="Search participants" value="${esc(sq)}" oninput="updatePartSearch(this.value)">
        <button id="part-clear" type="button" class="search-clear" aria-label="Clear participant search" ${sq ? '' : 'hidden'} onclick="updatePartSearch('');$('#part-q').value='';$('#part-q').focus()">${ic('x', 15)}</button>
      </div>
      ${sel('cat', 'Filter by group', [['all', 'All groups'], ...names.map(n => [n, n])])}
      ${sel('st', 'Filter by attendance status', [['all', 'All status'], ['in', 'Checked in'], ['out', 'Not yet in']])}
      ${sel('sort', 'Sort participants', Object.entries(SORTS).map(([k, v]) => [k, v[0]]))}
      ${names.length > 1 ? `<label class="toggle-label"><input type="checkbox" ${F.group ? 'checked' : ''} onchange="F.group=this.checked;render()"><span>Group by category</span></label>` : ''}
    </div>

    <div id="part-list">${detailBodyHtml(e)}</div>`;
}

function csv() {
  const e = ev(view);
  if (!e) return;
  const qv = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const rows = [['Name', 'Matric', 'Phone', 'Email', 'Group', 'Price (RM)', 'Attendance', 'Check-in time']]
    .concat(visible(e).map(r => [r.name, r.matric, r.phone, r.email, rc(r), r.price ?? e.price, r.in ? 'Hadir' : 'Absent', r.in ? new Date(r.in).toLocaleString('en-MY') : '']));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(l => l.map(qv).join(',')).join('\n')], { type: 'text/csv' }));
  a.download = e.title.replace(/\W+/g, '_') + '_participants.csv';
  a.click();
  URL.revokeObjectURL(a.href);
  toast('CSV exported');
}

function tog(id) {
  const r = S.regs.find(x => x.id === id);
  if (!r) return;
  r.in = r.in ? null : Date.now();
  save();
  render();
  toast(r.in ? `${r.name} checked in` : `Check-in undone for ${r.name}`);
}

function checkIn(c) {
  c = (c || '').trim().toUpperCase();
  if (!c) return { ok: 0, msg: 'Enter a ticket code to check in.' };
  const r = S.regs.find(x => x.code === c && x.eid === view);
  if (!r) return { ok: 0, msg: S.regs.some(x => x.code === c) ? 'This ticket belongs to a different event.' : 'Unknown ticket code: ' + c.slice(0, 24) };
  if (r.in) return { ok: 0, msg: `${r.name} already checked in at ${fmtTime(r.in)}.` };
  r.in = Date.now();
  save();
  render();
  return { ok: 1, reg: r, msg: `${r.name} checked in` };
}

function scan() {
  const el = $('#scan');
  flash(checkIn(el ? el.value : ''));
  if (el) el.value = '';
}

/* =========================================================
   QR SCANNER & CHECK-IN FEEDBACK
   ========================================================= */
let stream = null, raf = 0, lock = 0, last = { code: '', until: 0 };

function stopCam() {
  cancelAnimationFrame(raf);
  if (stream) {
    stream.getTracks().forEach(t => t.stop());
    stream = null;
  }
}

async function cam() {
  open(`
    ${modalHeader('Scan QR Pass', 'Align the participant’s QR code inside the frame.')}
    <div class="scanner-box">
      <video id="vid" playsinline muted></video>
      <div class="scanner-frame" aria-hidden="true"></div>
    </div>
    <div id="res" class="c mut" style="min-height:24px;font-weight:600;margin-top:10px" role="status">Starting camera…</div>
    <div class="row" style="justify-content:center;margin-top:12px">
      <button type="button" class="btn ghost" onclick="closeModal()">Done</button>
    </div>
  `, 'modal-title');

  if (typeof jsQR === 'undefined') {
    $('#res').textContent = 'Scanner library did not load. Check your internet connection and refresh.';
    $('#res').style.color = 'var(--danger)';
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } });
  } catch (e) {
    $('#res').textContent = 'Camera unavailable or permission denied. Use Upload QR photo or enter the ticket code manually.';
    $('#res').style.color = 'var(--danger)';
    return;
  }
  const v = $('#vid');
  v.srcObject = stream;
  await v.play();
  $('#res').textContent = 'Scanning… hold the QR steady inside the frame';
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  const tick = () => {
    if (!stream) return;
    if (v.videoWidth && Date.now() > lock) {
      cv.width = v.videoWidth; cv.height = v.videoHeight;
      cx.drawImage(v, 0, 0);
      const d = cx.getImageData(0, 0, cv.width, cv.height);
      const c = jsQR(d.data, d.width, d.height, { inversionAttempts: 'attemptBoth' });
      if (c && !(c.data === last.code && Date.now() < last.until)) {
        last = { code: c.data, until: Date.now() + 6000 };
        lock = Date.now() + 1500;
        flash(checkIn(c.data));
      }
    }
    raf = requestAnimationFrame(tick);
  };
  tick();
}

function fromImg(i) {
  const f = i.files[0];
  if (!f) return;
  if (typeof jsQR === 'undefined') return toast('Scanner library did not load. Refresh the page.');
  const im = new Image();
  im.onload = () => {
    const cv = document.createElement('canvas');
    cv.width = im.width; cv.height = im.height;
    const cx = cv.getContext('2d');
    cx.drawImage(im, 0, 0);
    const d = cx.getImageData(0, 0, cv.width, cv.height);
    const c = jsQR(d.data, d.width, d.height, { inversionAttempts: 'attemptBoth' });
    c ? flash(checkIn(c.data)) : toast('No QR code detected in that photo');
    URL.revokeObjectURL(im.src);
  };
  im.src = URL.createObjectURL(f);
  i.value = '';
}

const CHK = '<svg class="chk" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="25"/><path d="M14 27l8 8 16-17"/></svg>';
const CROSS = '<svg class="chk" viewBox="0 0 52 52" style="--ok:var(--danger)" aria-hidden="true"><circle cx="26" cy="26" r="25"/><path d="M17 17l18 18M35 17L17 35" style="stroke-dasharray:60;stroke-dashoffset:60"/></svg>';

function flash(r) {
  stopCam();
  const g = r.reg, e = g ? ev(g.eid) : null;
  open(`
    <div class="c pop">
      ${r.ok ? CHK : CROSS}
      <h2 id="modal-title">${r.ok ? 'Check-in Completed' : 'Check-in Failed'}</h2>
      ${r.ok
        ? `<div style="margin-top:8px"><strong style="font-size:17px">${esc(g.name)}</strong><div class="mut" style="margin-top:4px">${esc(g.matric)} · <span class="pill brand">${esc(rc(g))}</span></div><div class="mut" style="margin-top:4px">${esc(e ? e.title : '')}</div></div>`
        : `<p class="mut" style="margin:8px 0 0">${esc(r.msg)}</p>`}
      <div class="row" style="justify-content:center;margin-top:18px">
        <button type="button" class="btn ghost" onclick="closeModal()">Done</button>
        <button type="button" class="btn" onclick="cam()">${ic('camera', 16)}<span>Scan next</span></button>
      </div>
    </div>
  `, 'modal-title');
  beep(r.ok);
  if (navigator.vibrate) navigator.vibrate(r.ok ? 80 : [60, 40, 60]);
}

function beep(ok) {
  try {
    const a = new (window.AudioContext || window.webkitAudioContext)();
    const o = a.createOscillator();
    o.frequency.value = ok ? 880 : 300;
    o.connect(a.destination);
    o.start();
    setTimeout(() => { o.stop(); a.close(); }, ok ? 120 : 260);
  } catch (e) {}
}

function checkedInView(r) {
  const e = ev(r.eid) || { title: '' };
  closeModal();
  setTimeout(() => open(`
    <div class="c pop">
      ${CHK}
      <h2 id="modal-title">Check-in Completed</h2>
      <div style="margin-top:8px">
        <strong style="font-size:17px">${esc(r.name)}</strong>
        <div class="mut" style="margin-top:4px">${esc(e.title)}</div>
        <div style="margin-top:8px"><span class="pill ok">${ic('check', 13)} Hadir ${fmtTime(r.in)}</span></div>
      </div>
      <div class="row" style="justify-content:center;margin-top:18px">
        <button type="button" class="btn" onclick="closeModal()">Close</button>
      </div>
    </div>
  `, 'modal-title'), 320);
  if (navigator.vibrate) navigator.vibrate(120);
}

init();
