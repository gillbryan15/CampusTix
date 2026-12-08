/* CampusTix app logic
   Sections: icons, data sync, modal/a11y helpers, navigation, landing page,
   event directory & filters, registration, tickets, organizer workspace, QR scanner. */

const $ = s => document.querySelector(s);
const KEY = 'campustix_profile', LOCAL_STATE_KEY = 'campustix_state_v1', API = 'api.php', FEE = 0.5;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* Uniform 2px-stroke vector icons */
const ICONS = {
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>',
  pin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
  compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  qr: '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  back: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  alert: '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>'
};
const ic = (name, size = 16) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

/* ---------- Seed & Shared Data (synced with api.php) ---------- */
const seed = () => ({
  events: [
    { id: 'e1', title: 'UMS Fun Run 2026', date: '2026-11-14T06:30', venue: 'Dewan Besar Canselor', price: 12, cap: 200, cert: true, image: '', cats: [{ name: 'Group A', price: 12 }, { name: 'Group B', price: 15 }], desc: '5km campus run with Group A and Group B categories.' },
    { id: 'e2', title: 'Hackathon: Build for Sabah', date: '2026-11-21T09:00', venue: 'FKI Lab 3', price: 8, cap: 80, cert: true, image: '', desc: '24-hour hackathon. Meals included.' },
    { id: 'e3', title: 'Malam Kebudayaan', date: '2026-11-28T20:00', venue: 'Panggung Auditorium', price: 5, cap: 300, cert: false, image: '', desc: 'Cultural night with performances from every college.' },
    { id: 'e4', title: 'Career Talk: Tech Industry', date: '2026-12-02T14:00', venue: 'Dewan Kuliah A', price: 0, cap: 150, cert: true, image: '', desc: 'Free talk with industry speakers.' },
    { id: 'e5', title: 'Charity Futsal Cup', date: '2026-12-06T08:00', venue: 'Gelanggang Futsal', price: 20, cap: 64, cert: false, image: '', cats: [{ name: 'Student', price: 20 }, { name: 'Staff', price: 30 }], desc: 'Team registration. All proceeds go to charity.' },
    { id: 'e6', title: 'Photography Workshop', date: '2026-12-12T10:00', venue: 'Studio Media', price: 15, cap: 40, cert: true, image: '', desc: 'Hands-on workshop with a pro photographer.' }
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

function saveLocalFallback() {
  try { localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify({ events: S.events, regs: S.regs })); } catch (e) {}
}

async function save(extra) {
  try { localStorage.setItem(KEY, JSON.stringify(S.profile)); } catch (e) {}
  saveLocalFallback();
  pending++;
  try {
    const r = await fetch(API, { method: 'POST', body: JSON.stringify({ events: diff('events'), regs: diff('regs'), ...extra }) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    adopt(await r.json());
    saveLocalFallback();
    pending--;
    return true;
  } catch (e) {
    pending--;
    toast('Saved locally in browser storage.');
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
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(LOCAL_STATE_KEY)); } catch (err) {}
    if (cached && Array.isArray(cached.events)) {
      S.events = cached.events;
      S.regs = Array.isArray(cached.regs) ? cached.regs : [];
    } else {
      S.events = seed().events;
    }
  }
  render();
  setInterval(poll, 2000);
}

/* ---------- App State & Formatting ---------- */
let role = 'p', tab = 'home', view = null;
let q = '';
let bFilter = { date: '', time: 'all', type: 'all', cert: 'all' };
let sq = '', F = { cat: 'all', st: 'all', sort: 'name', group: true };

const fmt = d => new Date(d).toLocaleString('en-MY', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const fmtTime = d => new Date(d).toLocaleTimeString('en-MY', { hour: 'numeric', minute: '2-digit' });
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

/* ---------- Toast ---------- */
let toastTimer = 0;
function toast(t) {
  const x = $('#toast');
  x.textContent = t;
  x.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => x.classList.remove('on'), 3000);
}

/* ---------- Mobile Sidebar Drawer ---------- */
function openNav() {
  $('#sidebar').classList.add('open');
  $('#sidebar-backdrop').classList.add('on');
  $('#menu-btn').setAttribute('aria-expanded', 'true');
}
function closeNav() {
  $('#sidebar').classList.remove('open');
  $('#sidebar-backdrop').classList.remove('on');
  $('#menu-btn').setAttribute('aria-expanded', 'false');
}
$('#menu-btn').onclick = openNav;
$('#nav-close').onclick = closeNav;
$('#sidebar-backdrop').onclick = closeNav;

/* ---------- Top-Right Global Event Search ---------- */
const topSearchInput = $('#top-search');
topSearchInput.addEventListener('input', e => {
  q = e.target.value;
  if (role !== 'p') {
    setRole('p', 'browse');
    return;
  }
  if (tab !== 'browse') {
    tab = 'browse';
    render();
    const el = $('#top-search');
    if (el) { el.value = q; el.focus(); }
  } else {
    const bq = $('#browse-q');
    if (bq && bq.value !== q) bq.value = q;
    refreshBrowseList();
  }
});
$('#top-search-form').addEventListener('submit', e => {
  e.preventDefault();
  q = topSearchInput.value;
  if (role !== 'p') setRole('p', 'browse');
  else if (tab !== 'browse') { tab = 'browse'; render(); }
  else refreshBrowseList();
});

/* ---------- Accessible Modal & Focus Trap ---------- */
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
      new QRCode(el, { text: el.dataset.qr, width: 220, height: 220, colorDark: '#231c16', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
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
  if (e.key === 'Escape' && $('#sidebar').classList.contains('open')) { closeNav(); return; }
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
function setRole(next, targetTab) {
  role = next;
  tab = targetTab || (next === 'p' ? 'home' : 'dash');
  view = null;
  $('#rp').className = next === 'p' ? 'on' : '';
  $('#rp').setAttribute('aria-pressed', String(next === 'p'));
  $('#ro').className = next === 'o' ? 'on' : '';
  $('#ro').setAttribute('aria-pressed', String(next === 'o'));
  closeNav();
  render();
}
$('#rp').onclick = () => setRole('p');
$('#ro').onclick = () => setRole('o');
$('#brand-home').onclick = () => setRole('p', 'home');

function goTab(k) {
  tab = k;
  view = null;
  closeNav();
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function myTicketsList() {
  const m = (S.profile.matric || '').toUpperCase();
  return m ? S.regs.filter(r => r.matric === m) : [];
}

function currentTitle() {
  if (role === 'p') {
    if (tab === 'home') return 'Home';
    if (tab === 'browse') return 'Browse Events';
    return 'My Tickets';
  }
  if (view) {
    const e = ev(view);
    return e ? e.title : 'Event';
  }
  return 'Organizer Workspace';
}

function render(fromPoll = false) {
  const activeId = fromPoll && document.activeElement ? document.activeElement.id : null;
  const selStart = activeId && document.activeElement.selectionStart;

  const ticketCount = myTicketsList().length;
  const T = role === 'p'
    ? [
        ['home', 'Home', 'home', null],
        ['browse', 'Browse events', 'compass', S.events.length],
        ['tickets', 'My tickets', 'ticket', ticketCount]
      ]
    : [
        ['dash', 'My events', 'calendar', S.events.length]
      ];

  $('#tabs').innerHTML = T.map(([k, l, icon, count]) =>
    `<button type="button" class="side-tab ${tab === k && !view ? 'on' : ''}" aria-current="${tab === k && !view ? 'page' : 'false'}" onclick="goTab('${k}')">
      <span class="side-tab-l">${ic(icon, 16)}<span>${l}</span></span>
      ${count !== null ? `<span class="tab-count">${count}</span>` : ''}
    </button>`
  ).join('');

  $('#topbar-title').textContent = currentTitle();
  $('#top-search-form').style.display = role === 'p' ? '' : 'none';
  if ($('#top-search').value !== q && document.activeElement !== $('#top-search')) {
    $('#top-search').value = q;
  }

  $('#main').innerHTML = role === 'p'
    ? (tab === 'home' ? landing() : tab === 'browse' ? browse() : tickets())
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
   LANDING PAGE (CONCISE HERO + HOW IT WORKS + 3 FEATURED)
   ========================================================= */
function landing() {
  const preview = [...S.events]
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 3);

  return `
    <section class="hero">
      <p class="hero-kicker">Campus Event Ticketing</p>
      <h1>Every campus event. One QR pass.</h1>
      <p class="hero-lead">Browse upcoming runs, workshops, hackathons, and cultural nights across campus. Register in under a minute and check in at the door without paper lists.</p>
      <div class="hero-actions">
        <button type="button" class="btn" onclick="goTab('browse')">Browse events ${ic('arrowRight', 16)}</button>
        <button type="button" class="btn ghost" onclick="goTab('tickets')">My tickets</button>
      </div>
    </section>

    <section class="how-section" aria-label="How CampusTix works">
      <div class="section-head">
        <h2>How it works</h2>
      </div>
      <div class="steps-grid">
        <div class="step-item">
          <div class="step-num">01</div>
          <h3>Find your event</h3>
          <p>Filter campus events by date, time of day, ticket type, or certificate availability.</p>
        </div>
        <div class="step-item">
          <div class="step-num">02</div>
          <h3>Register in seconds</h3>
          <p>Pick your category, enter your student details once, and receive your QR code immediately.</p>
        </div>
        <div class="step-item">
          <div class="step-num">03</div>
          <h3>Scan at the door</h3>
          <p>Show your QR pass at the urusetia desk. Attendance updates live on both screens.</p>
        </div>
      </div>
    </section>

    <section class="featured-section">
      <div class="section-head">
        <h2>Upcoming highlights</h2>
        <button type="button" class="text-link" onclick="goTab('browse')">See all ${S.events.length} events ${ic('arrowRight', 15)}</button>
      </div>
      ${preview.length
        ? `<div class="grid">${preview.map(card).join('')}</div>`
        : `<div class="empty"><h3>No upcoming events</h3><p>Check back soon for new campus listings.</p></div>`}
    </section>`;
}

/* =========================================================
   BROWSE EVENTS (CUSTOM FILTERS: DATE, TIME, TYPE, CERT)
   ========================================================= */
function timeSlotOf(dateStr) {
  const h = new Date(dateStr).getHours();
  if (isNaN(h)) return '';
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

function filteredEvents() {
  return S.events.filter(e => {
    if (q) {
      const hay = (e.title + ' ' + e.venue + ' ' + (e.desc || '')).toLowerCase();
      if (!hay.includes(q.toLowerCase())) return false;
    }
    if (bFilter.date) {
      const eventDate = String(e.date || '').slice(0, 10);
      if (eventDate !== bFilter.date) return false;
    }
    if (bFilter.time !== 'all' && timeSlotOf(e.date) !== bFilter.time) return false;
    if (bFilter.type !== 'all') {
      const prices = catsOf(e).map(c => Number(c.price) || 0);
      const isFree = Math.min(...prices) === 0;
      if (bFilter.type === 'free' && !isFree) return false;
      if (bFilter.type === 'paid' && Math.max(...prices) === 0) return false;
    }
    if (bFilter.cert !== 'all') {
      const hasCert = !!e.cert;
      if (bFilter.cert === 'yes' && !hasCert) return false;
      if (bFilter.cert === 'no' && hasCert) return false;
    }
    return true;
  });
}

function hasActiveFilters() {
  return Boolean(q || bFilter.date || bFilter.time !== 'all' || bFilter.type !== 'all' || bFilter.cert !== 'all');
}

function resetBrowseFilters() {
  q = '';
  bFilter = { date: '', time: 'all', type: 'all', cert: 'all' };
  const ts = $('#top-search');
  if (ts) ts.value = '';
  render();
}

function browseListHtml() {
  const L = filteredEvents();
  if (!L.length) {
    return `<div class="empty">
      <h3>No events match these filters</h3>
      <p>Adjust the date, time, ticket type, or certificate filter to see more campus events.</p>
      ${hasActiveFilters() ? `<button type="button" class="btn ghost sm" onclick="resetBrowseFilters()">Reset filters</button>` : ''}
    </div>`;
  }
  return `<div class="grid">${L.map(card).join('')}</div>`;
}

function refreshBrowseList() {
  const list = $('#browse-list');
  if (list) list.innerHTML = browseListHtml();
  const meta = $('#browse-meta');
  if (meta) {
    const count = filteredEvents().length;
    meta.innerHTML = `<span>Showing <strong>${count}</strong> of ${S.events.length} events</span>${hasActiveFilters() ? `<button type="button" class="text-link" onclick="resetBrowseFilters()">Reset filters</button>` : ''}`;
  }
}

function setBrowseQuery(val) {
  q = val;
  const ts = $('#top-search');
  if (ts && ts.value !== val) ts.value = val;
  refreshBrowseList();
}

function setBrowseFilter(key, val) {
  bFilter[key] = val;
  refreshBrowseList();
}

function browse() {
  const count = filteredEvents().length;
  return `
    <section class="page-head">
      <div>
        <h1>Browse Events</h1>
        <p>Filter by date, time of day, ticket type, or certificate.</p>
      </div>
    </section>

    <section class="filter-panel" aria-label="Event filters">
      <div class="filter-grid">
        <div class="filter-field">
          <label for="browse-q">Search</label>
          <input id="browse-q" type="search" placeholder="Event name or venue…" value="${esc(q)}" oninput="setBrowseQuery(this.value)">
        </div>
        <div class="filter-field">
          <label for="bf-date">Date</label>
          <input id="bf-date" type="date" value="${esc(bFilter.date)}" onchange="setBrowseFilter('date', this.value)">
        </div>
        <div class="filter-field">
          <label for="bf-time">Time</label>
          <select id="bf-time" onchange="setBrowseFilter('time', this.value)">
            <option value="all" ${bFilter.time === 'all' ? 'selected' : ''}>Any time</option>
            <option value="morning" ${bFilter.time === 'morning' ? 'selected' : ''}>Morning (before 12 PM)</option>
            <option value="afternoon" ${bFilter.time === 'afternoon' ? 'selected' : ''}>Afternoon (12–5 PM)</option>
            <option value="evening" ${bFilter.time === 'evening' ? 'selected' : ''}>Evening (after 5 PM)</option>
          </select>
        </div>
        <div class="filter-field">
          <label for="bf-type">Event type</label>
          <select id="bf-type" onchange="setBrowseFilter('type', this.value)">
            <option value="all" ${bFilter.type === 'all' ? 'selected' : ''}>All types</option>
            <option value="free" ${bFilter.type === 'free' ? 'selected' : ''}>Unpaid (Free)</option>
            <option value="paid" ${bFilter.type === 'paid' ? 'selected' : ''}>Paid</option>
          </select>
        </div>
        <div class="filter-field">
          <label for="bf-cert">Certificate</label>
          <select id="bf-cert" onchange="setBrowseFilter('cert', this.value)">
            <option value="all" ${bFilter.cert === 'all' ? 'selected' : ''}>Any</option>
            <option value="yes" ${bFilter.cert === 'yes' ? 'selected' : ''}>With certificate</option>
            <option value="no" ${bFilter.cert === 'no' ? 'selected' : ''}>No certificate</option>
          </select>
        </div>
      </div>
      <div class="filter-meta" id="browse-meta">
        <span>Showing <strong>${count}</strong> of ${S.events.length} events</span>
        ${hasActiveFilters() ? `<button type="button" class="text-link" onclick="resetBrowseFilters()">Reset filters</button>` : ''}
      </div>
    </section>

    <div id="browse-list">${browseListHtml()}</div>`;
}

/* ---------- Event Card with Image Placeholder ---------- */
function mediaFallback(img) {
  if (!img || !img.parentNode) return;
  const ph = document.createElement('div');
  ph.className = 'media-placeholder';
  ph.innerHTML = `${ic('image', 22)}<span>Event image</span>`;
  img.replaceWith(ph);
}

function eventMediaHtml(e, badgeHtml) {
  const inner = e.image
    ? `<img src="${esc(e.image)}" alt="${esc(e.title)}" loading="lazy" onerror="mediaFallback(this)">`
    : `<div class="media-placeholder">${ic('image', 22)}<span>Event image</span></div>`;
  return `<div class="event-media">${inner}<div class="media-badges">${badgeHtml}</div></div>`;
}

function card(e) {
  const regCount = S.regs.filter(r => r.eid === e.id).length;
  const n = Math.max(0, e.cap - regCount);
  const pct = Math.min(100, Math.round((regCount / Math.max(1, e.cap)) * 100));
  const prices = catsOf(e).map(c => Number(c.price) || 0);
  const isFree = Math.min(...prices) === 0 && Math.max(...prices) === 0;
  const lowSpots = n > 0 && (n <= 10 || pct >= 85);

  const leftBadge = e.cert ? `<span class="pill overlay">${ic('award', 13)} Certificate</span>` : '<span></span>';
  const rightBadge = n <= 0
    ? `<span class="pill danger">Sold out</span>`
    : (lowSpots ? `<span class="pill warn">${n} left</span>` : `<span class="pill overlay">${n} spots</span>`);

  return `<article class="card interactive">
    ${eventMediaHtml(e, leftBadge + rightBadge)}
    <div class="cb">
      <h3>${esc(e.title)}</h3>
      <div class="meta-list">
        <div class="meta-item">${ic('calendar', 14)}<span>${fmt(e.date)}</span></div>
        <div class="meta-item">${ic('pin', 14)}<span>${esc(e.venue)}</span></div>
      </div>
      ${e.desc ? `<p class="desc">${esc(e.desc)}</p>` : ''}
      ${catsOf(e).length > 1 ? `<div class="cat-tags">${catsOf(e).map(c => `<span class="cat-tag">${esc(c.name)} · ${rm(c.price)}</span>`).join('')}</div>` : ''}
      <div class="cap-block">
        <div class="cap-head"><span>Registered</span><strong>${regCount} / ${e.cap}</strong></div>
        <div class="progress" aria-hidden="true"><div class="progress-fill ${n <= 0 ? 'full' : (lowSpots ? 'warn' : '')}" style="width:${pct}%"></div></div>
      </div>
      <div class="row card-foot">
        <span class="price ${isFree ? 'free' : ''}">${priceLabel(e)}</span>
        <button type="button" class="btn sm" ${n <= 0 ? 'disabled' : ''} onclick="reg('${e.id}')">${n <= 0 ? 'Sold out' : 'Register'}</button>
      </div>
    </div>
  </article>`;
}

/* ---------- Registration Modal ---------- */
let selectedCat = 0;

function reg(id) {
  const e = ev(id), p = S.profile, cs = catsOf(e);
  selectedCat = 0;
  open(`
    ${modalHeader(esc(e.title), `${fmt(e.date)} · ${esc(e.venue)}`)}
    <form id="reg-form" novalidate onsubmit="event.preventDefault();pay('${id}')">
      ${cs.length > 1 ? `
        <div class="field">
          <label id="cat-lbl">Category<span class="req">*</span></label>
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
        <input id="f_n" name="name" autocomplete="name" value="${esc(p.name)}" placeholder="Aisyah binti Ahmad" aria-describedby="err_n" oninput="clearFieldErr('f_n')">
        <div id="err_n" class="field-err" role="alert"></div>
      </div>

      <div class="two">
        <div class="field">
          <label for="f_m">Matric number<span class="req">*</span></label>
          <input id="f_m" name="matric" value="${esc(p.matric)}" placeholder="BI2312345" aria-describedby="err_m" oninput="clearFieldErr('f_m')">
          <div id="err_m" class="field-err" role="alert"></div>
        </div>
        <div class="field">
          <label for="f_p">Phone<span class="req">*</span></label>
          <input id="f_p" name="tel" type="tel" autocomplete="tel" value="${esc(p.phone)}" placeholder="012-3456789" aria-describedby="err_p" oninput="clearFieldErr('f_p')">
          <div id="err_p" class="field-err" role="alert"></div>
        </div>
      </div>

      <div class="field">
        <label for="f_e">Email<span class="req">*</span></label>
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
       <div class="summary-row total"><span>Total</span><span>${rm(price + FEE)}</span></div>`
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
  else if (!/^[0-9+\-() ]{9,16}$/.test(p.phone)) fail('f_p', 'Use 9–15 digits.');
  if (!p.email) fail('f_e', 'Enter your email.');
  else if (!/^\S+@\S+\.\S+$/.test(p.email)) fail('f_e', 'Enter a valid email.');

  if (firstBad) { $('#' + firstBad).focus(); return; }

  if (S.regs.some(r => r.eid === id && r.matric === p.matric)) {
    $('#form-err').innerHTML = `${ic('alert', 16)}<span>Matric ${esc(p.matric)} is already registered for this event.</span>`;
    return;
  }
  if (left(e) <= 0) {
    $('#form-err').innerHTML = `${ic('alert', 16)}<span>This event is sold out.</span>`;
    return;
  }

  S.profile = p;
  open(`<div class="c" style="padding:18px 0"><div class="spin" aria-hidden="true"></div><h2 id="modal-title">${c.price ? 'Processing payment…' : 'Issuing ticket…'}</h2></div>`, 'modal-title');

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
  }, 1000);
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
    <div class="c">
      ${anim
        ? `<svg class="chk" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="25"/><path d="M14 27l8 8 16-17"/></svg>
           <h2 id="modal-title">${r.paid ? 'Payment Completed' : 'Registration Confirmed'}</h2>
           <div class="mut" style="margin-top:4px">Show this QR pass at the urusetia desk.</div>`
        : `${modalHeader(esc(e.title), 'Show this QR pass at the urusetia desk.')}`}
      <div class="qr-pass">
        <div class="qr" data-qr="${esc(r.code)}" aria-label="QR code ${esc(r.code)}"></div>
        <strong>${esc(r.name)}</strong>
        <div class="mut">${esc(r.matric)} · <span class="pill brand">${esc(rc(r))}</span></div>
        <button type="button" class="code-copy" onclick="copyCode('${esc(r.code)}')" title="Copy ticket code">
          <span>${esc(r.code)}</span>${ic('copy', 14)}
        </button>
      </div>
      <div class="row" style="justify-content:center">
        <button type="button" class="btn" onclick="closeModal();goTab('tickets')">${anim ? 'View my tickets' : 'Done'}</button>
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
  if (val) toast(`Loaded tickets for ${val}`);
}

function tickets() {
  const m = (S.profile.matric || '').toUpperCase();
  const L = myTicketsList();

  const header = `
    <section class="page-head">
      <div>
        <h1>My Tickets</h1>
        <p>Your registered passes and live check-in status.</p>
      </div>
    </section>
    <div class="lookup-bar">
      <div>
        <strong style="font-family:var(--font-ui);font-size:14px">${m ? `Matric: <span class="mono">${esc(m)}</span>` : 'Find your passes'}</strong>
      </div>
      <form class="lookup-form" onsubmit="event.preventDefault();lookupMatric()">
        <input id="lookup-m" placeholder="Enter matric number (e.g. BI2312345)" aria-label="Matric number" value="${esc(m)}">
        <button type="submit" class="btn ghost sm">Load</button>
      </form>
    </div>`;

  if (!L.length) {
    return header + `<div class="empty">
      <h3>${m ? `No tickets for ${esc(m)}` : 'No tickets yet'}</h3>
      <p>Register for an event to receive your QR pass.</p>
      <button type="button" class="btn sm" onclick="goTab('browse')">Browse events</button>
    </div>`;
  }

  return header + `<div class="grid">${L.map(r => {
    const e = ev(r.eid) || { title: 'Event removed', date: r.at, venue: '—' };
    return `<article class="ticket-card">
      <div class="ticket-top">
        <div class="ticket-head">
          <h3 style="margin:0;font-size:18px">${esc(e.title)}</h3>
          <span class="pill ${r.in ? 'ok' : 'brand'}">${r.in ? ic('check', 13) + ' Checked in' : ic('qr', 13) + ' Ready'}</span>
        </div>
        <div class="meta-list">
          <div class="meta-item">${ic('calendar', 14)}<span>${fmt(e.date)}</span></div>
          <div class="meta-item">${ic('pin', 14)}<span>${esc(e.venue)}</span></div>
        </div>
      </div>
      <div class="ticket-divider" aria-hidden="true"></div>
      <div class="ticket-bottom">
        <div class="ticket-meta">
          <span class="pill">${esc(rc(r))}</span>
          <span class="mono mut">${esc(r.code)}</span>
        </div>
        <button type="button" class="btn sm" onclick="done(S.regs.find(x=>x.id==='${r.id}'),false)">${ic('qr', 15)}<span>${r.in ? 'Receipt' : 'Show QR'}</span></button>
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
        <h1>My Events</h1>
        <p>Manage listings, categories, and door check-in.</p>
      </div>
      <button type="button" class="btn" onclick="eventForm()">${ic('plus', 16)}<span>Create event</span></button>
    </section>

    <div class="stats">
      <div class="stat"><div class="stat-label">Events</div><b>${S.events.length}</b></div>
      <div class="stat"><div class="stat-label">Registered</div><b>${totalRegs}</b></div>
      <div class="stat"><div class="stat-label">Checked in</div><b>${totalIn}</b></div>
      <div class="stat"><div class="stat-label">Attendance</div><b>${rate}%</b></div>
    </div>

    ${S.events.length ? `<div class="grid">${S.events.map(e => {
      const R = S.regs.filter(r => r.eid === e.id);
      const A = R.filter(r => r.in).length;
      const fillPct = Math.min(100, Math.round((R.length / Math.max(1, e.cap)) * 100));
      const badges = (e.cert ? `<span class="pill overlay">${ic('award', 13)} Certificate</span>` : '<span></span>') + `<span class="pill overlay">${priceLabel(e)}</span>`;
      return `<article class="card">
        ${eventMediaHtml(e, badges)}
        <div class="cb">
          <h3>${esc(e.title)}</h3>
          <div class="meta-list">
            <div class="meta-item">${ic('calendar', 14)}<span>${fmt(e.date)}</span></div>
            <div class="meta-item">${ic('pin', 14)}<span>${esc(e.venue)}</span></div>
          </div>
          <div class="cap-block">
            <div class="cap-head"><span>${R.length}/${e.cap} registered</span><strong>${A} checked in</strong></div>
            <div class="progress" aria-hidden="true"><div class="progress-fill ${fillPct >= 100 ? 'full' : ''}" style="width:${fillPct}%"></div></div>
          </div>
          <div class="row card-foot">
            <button type="button" class="btn sm" onclick="view='${e.id}';sq='';F={cat:'all',st:'all',sort:'name',group:true};render()">${ic('users', 15)}<span>Participants</span></button>
            <div style="display:flex;gap:6px">
              <button type="button" class="btn ghost sm" onclick="eventForm('${e.id}')">${ic('edit', 14)}<span>Edit</span></button>
              <button type="button" class="btn ghost sm red" onclick="confirmDelete('${e.id}')" aria-label="Delete ${esc(e.title)}">${ic('trash', 14)}</button>
            </div>
          </div>
        </div>
      </article>`;
    }).join('')}</div>` : `<div class="empty">
      <h3>No events yet</h3>
      <p>Create your first event to start accepting registrations.</p>
      <button type="button" class="btn sm" onclick="eventForm()">${ic('plus', 15)}<span>Create event</span></button>
    </div>`}`;
}

function catRow(c) {
  return `<div class="cat-editor-row">
    <input class="c_n" placeholder="Group A" aria-label="Category name" value="${esc(c.name)}">
    <input class="c_p" type="number" min="0" step="0.5" placeholder="RM" aria-label="Price in RM" value="${c.price}">
    <button type="button" class="btn ghost sm red" onclick="this.parentNode.remove()" aria-label="Remove category">${ic('x', 15)}</button>
  </div>`;
}
function addCat() { $('#cats').insertAdjacentHTML('beforeend', catRow({ name: '', price: 0 })); }

let draftImg = '', uploadingImg = false;

function renderImgPreview() {
  const box = $('#g_img_preview');
  const rmBtn = $('#g_img_rm');
  if (!box) return;
  if (draftImg) {
    box.innerHTML = `<img src="${esc(draftImg)}" alt="Event cover preview" onerror="mediaFallback(this)">`;
  } else {
    box.innerHTML = `<div class="media-placeholder">${ic('image', 22)}<span>Event image</span></div>`;
  }
  if (rmBtn) rmBtn.hidden = !draftImg;
}

function setImgUrl(val) {
  draftImg = val.trim();
  const st = $('#g_img_status');
  if (st) st.textContent = '';
  renderImgPreview();
}

function clearEventImage() {
  draftImg = '';
  const inp = $('#g_img'), f = $('#g_img_file'), st = $('#g_img_status');
  if (inp) inp.value = '';
  if (f) f.value = '';
  if (st) st.textContent = '';
  renderImgPreview();
}

function compressToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const maxW = 960;
      const scale = img.width > maxW ? maxW / img.width : 1;
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * scale);
      cv.height = Math.round(img.height * scale);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      resolve(cv.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Invalid image')); };
    img.src = url;
  });
}

async function uploadEventImage(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const st = $('#g_img_status'), saveBtn = $('#g_save_btn');
  if (file.size > 5 * 1024 * 1024) {
    if (st) st.textContent = 'Image must be 5 MB or smaller.';
    input.value = '';
    return;
  }
  uploadingImg = true;
  if (saveBtn) saveBtn.disabled = true;
  if (st) st.textContent = 'Uploading…';

  try {
    const fd = new FormData();
    fd.append('image', file);
    const res = await fetch(API + '?action=upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Upload failed');
    draftImg = data.url;
    if ($('#g_img')) $('#g_img').value = data.url;
    if (st) st.textContent = 'Saved locally in uploads/.';
    renderImgPreview();
  } catch (err) {
    // Offline fallback when XAMPP/PHP isn't running
    try {
      draftImg = await compressToDataUrl(file);
      if ($('#g_img')) $('#g_img').value = '';
      if (st) st.textContent = 'Saved locally in browser storage.';
      renderImgPreview();
    } catch (e2) {
      if (st) st.textContent = err.message || 'Could not load image.';
    }
  } finally {
    uploadingImg = false;
    if (saveBtn) saveBtn.disabled = false;
    input.value = '';
  }
}

function eventForm(id) {
  const e = id ? ev(id) : { title: '', date: '', venue: '', cap: 100, cert: false, image: '', desc: '' };
  const cs = id ? catsOf(e) : [{ name: 'General', price: 0 }];
  draftImg = e.image || '';
  uploadingImg = false;
  const isDataUrl = draftImg.startsWith('data:');

  open(`
    ${modalHeader(id ? 'Edit event' : 'Create event')}
    <form novalidate onsubmit="event.preventDefault();saveEv('${id || ''}')">
      <div class="field">
        <label for="g_t">Title<span class="req">*</span></label>
        <input id="g_t" value="${esc(e.title)}" placeholder="UMS Fun Run 2026">
      </div>
      <div class="two">
        <div class="field">
          <label for="g_d">Date &amp; time<span class="req">*</span></label>
          <input id="g_d" type="datetime-local" value="${esc(e.date)}">
        </div>
        <div class="field">
          <label for="g_c">Capacity<span class="req">*</span></label>
          <input id="g_c" type="number" min="1" value="${e.cap}">
        </div>
      </div>
      <div class="field">
        <label for="g_v">Venue<span class="req">*</span></label>
        <input id="g_v" value="${esc(e.venue)}" placeholder="Dewan Besar Canselor">
      </div>
      <div class="field">
        <label>Event image</label>
        <div class="img-uploader">
          <div id="g_img_preview" class="img-preview"></div>
          <div class="img-actions">
            <label class="btn ghost sm" style="margin:0;cursor:pointer">
              ${ic('upload', 14)}<span>Upload image</span>
              <input id="g_img_file" type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onchange="uploadEventImage(this)">
            </label>
            <button id="g_img_rm" type="button" class="btn ghost sm red" ${draftImg ? '' : 'hidden'} onclick="clearEventImage()">Remove</button>
            <span id="g_img_status" class="img-status">${isDataUrl ? 'Stored in browser storage.' : ''}</span>
          </div>
          <input id="g_img" type="text" value="${isDataUrl ? '' : esc(draftImg)}" placeholder="Or paste an image URL…" aria-label="Event image URL" oninput="setImgUrl(this.value)">
        </div>
      </div>
      <div class="field">
        <label class="toggle-label" style="width:100%;justify-content:flex-start">
          <input id="g_cert" type="checkbox" ${e.cert ? 'checked' : ''}>
          <span>Provides certificate</span>
        </label>
      </div>
      <div class="field">
        <label>Categories &amp; prices (RM, 0 = free)<span class="req">*</span></label>
        <div id="cats">${cs.map(catRow).join('')}</div>
        <button type="button" class="btn ghost sm" onclick="addCat()">${ic('plus', 14)}<span>Add category</span></button>
      </div>
      <div class="field">
        <label for="g_s">Description</label>
        <textarea id="g_s" rows="3">${esc(e.desc)}</textarea>
      </div>
      <div id="ev-err" class="form-alert" role="alert"></div>
      <div class="row" style="margin-top:16px">
        <button type="button" class="btn ghost" onclick="closeModal()">Cancel</button>
        <button id="g_save_btn" type="submit" class="btn">Save event</button>
      </div>
    </form>
  `, 'modal-title');
  renderImgPreview();
}

function saveEv(id) {
  if (uploadingImg) return;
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
    image: draftImg || v('img'),
    cert: !!$('#g_cert').checked,
    desc: v('s'),
    cats,
    price: cats.length ? Math.min(...cats.map(c => c.price)) : 0
  };
  if (!o.title || !o.date || !o.venue) return showErr('Title, date & time, and venue are required.');
  if (!cats.length || cats.some(c => !c.name)) return showErr('Name every category.');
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
    ${modalHeader('Delete event?', 'This cannot be undone.')}
    <p style="margin:14px 0 0;color:var(--tx-secondary)">
      Delete <strong>${esc(e.title)}</strong>${regCount ? ` and its <strong>${regCount}</strong> registration${regCount > 1 ? 's' : ''}` : ''}?
    </p>
    <div class="row" style="margin-top:20px">
      <button type="button" class="btn ghost" onclick="closeModal()">Cancel</button>
      <button type="button" class="btn danger" onclick="del('${id}')">${ic('trash', 15)}<span>Delete</span></button>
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

/* ---------- Organizer Event Detail & Attendance ---------- */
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
    return `<div class="empty" style="padding:28px 16px"><h3>No participants match</h3><p>Adjust your search or filters.</p></div>`;
  }
  return `<div class="tw"><table>
    <thead><tr><th>Participant</th><th>Matric</th>${showGroup ? '<th>Group</th>' : ''}<th>Phone</th><th>Attendance</th><th style="text-align:right">Action</th></tr></thead>
    <tbody>${L.map(r => `<tr>
      <td><div class="td-name">${esc(r.name)}</div><div class="td-sub">${esc(r.email)}</div></td>
      <td class="mono">${esc(r.matric)}</td>
      ${showGroup ? `<td><span class="cat-tag">${esc(rc(r))}</span></td>` : ''}
      <td class="mono">${esc(r.phone)}</td>
      <td><span class="pill ${r.in ? 'ok' : ''}">${r.in ? ic('check', 13) + ' Hadir ' + fmtTime(r.in) : ic('clock', 13) + ' Absent'}</span></td>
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
      <button type="button" class="btn ghost sm" onclick="view=null;render()">${ic('back', 15)}<span>All events</span></button>
    </div>

    <section class="page-head">
      <div>
        <h1>${esc(e.title)}</h1>
        <p>${fmt(e.date)} · ${esc(e.venue)}${e.cert ? ' · Certificate included' : ''}</p>
      </div>
      <button type="button" class="btn ghost sm" onclick="csv()">${ic('download', 15)}<span>Export CSV</span></button>
    </section>

    <div class="stats">
      <div class="stat"><div class="stat-label">Registered</div><b>${all.length} <span class="mut" style="font-size:15px;font-weight:500">/ ${e.cap}</span></b></div>
      <div class="stat"><div class="stat-label">Attended</div><b>${A}</b></div>
      <div class="stat"><div class="stat-label">Not yet in</div><b>${all.length - A}</b></div>
      <div class="stat"><div class="stat-label">Ticket sales</div><b>${rmMoney(sales)}</b></div>
    </div>

    <section class="panel" aria-label="Check-in station">
      <h2 class="panel-title">${ic('qr', 17)}<span>Check-in</span></h2>
      <div class="checkin-grid">
        <button type="button" class="btn" onclick="cam()">${ic('camera', 16)}<span>Scan QR</span></button>
        <label class="btn ghost" style="margin:0;cursor:pointer">
          ${ic('upload', 15)}<span>Upload photo</span>
          <input type="file" accept="image/*" capture="environment" hidden onchange="fromImg(this)">
        </label>
        <form class="manual-code" onsubmit="event.preventDefault();scan()">
          <input id="scan" placeholder="Ticket code (CT-…)" aria-label="Ticket code">
          <button type="submit" class="btn soft">Check in</button>
        </form>
      </div>
    </section>

    <div class="bar">
      <div class="search-wrap">
        <span class="search-ic">${ic('search', 16)}</span>
        <input id="part-q" type="search" placeholder="Search name, matric or phone…" aria-label="Search participants" value="${esc(sq)}" oninput="updatePartSearch(this.value)">
      </div>
      ${sel('cat', 'Filter by group', [['all', 'All groups'], ...names.map(n => [n, n])])}
      ${sel('st', 'Filter by status', [['all', 'All status'], ['in', 'Checked in'], ['out', 'Not yet in']])}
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
  if (!c) return { ok: 0, msg: 'Enter a ticket code.' };
  const r = S.regs.find(x => x.code === c && x.eid === view);
  if (!r) return { ok: 0, msg: S.regs.some(x => x.code === c) ? 'Ticket belongs to a different event.' : 'Unknown ticket: ' + c.slice(0, 24) };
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
   QR SCANNER & FEEDBACK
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
    ${modalHeader('Scan QR Pass', 'Hold the QR code steady inside the frame.')}
    <div class="scanner-box">
      <video id="vid" playsinline muted></video>
      <div class="scanner-frame" aria-hidden="true"></div>
    </div>
    <div id="res" class="c mut" style="min-height:24px;margin-top:10px" role="status">Starting camera…</div>
    <div class="row" style="justify-content:center;margin-top:12px">
      <button type="button" class="btn ghost" onclick="closeModal()">Done</button>
    </div>
  `, 'modal-title');

  if (typeof jsQR === 'undefined') {
    $('#res').textContent = 'Scanner library failed to load. Refresh the page.';
    $('#res').style.color = 'var(--danger)';
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } });
  } catch (e) {
    $('#res').textContent = 'Camera unavailable. Use Upload photo or enter the ticket code.';
    $('#res').style.color = 'var(--danger)';
    return;
  }
  const v = $('#vid');
  v.srcObject = stream;
  await v.play();
  $('#res').textContent = 'Scanning…';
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
  if (typeof jsQR === 'undefined') return toast('Scanner library failed to load.');
  const im = new Image();
  im.onload = () => {
    const cv = document.createElement('canvas');
    cv.width = im.width; cv.height = im.height;
    const cx = cv.getContext('2d');
    cx.drawImage(im, 0, 0);
    const d = cx.getImageData(0, 0, cv.width, cv.height);
    const c = jsQR(d.data, d.width, d.height, { inversionAttempts: 'attemptBoth' });
    c ? flash(checkIn(c.data)) : toast('No QR code found in photo');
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
    <div class="c">
      ${r.ok ? CHK : CROSS}
      <h2 id="modal-title">${r.ok ? 'Check-in Completed' : 'Check-in Failed'}</h2>
      ${r.ok
        ? `<div style="margin-top:8px"><strong>${esc(g.name)}</strong><div class="mut" style="margin-top:4px">${esc(g.matric)} · <span class="pill brand">${esc(rc(g))}</span></div><div class="mut" style="margin-top:4px">${esc(e ? e.title : '')}</div></div>`
        : `<p class="mut" style="margin:8px 0 0">${esc(r.msg)}</p>`}
      <div class="row" style="justify-content:center;margin-top:18px">
        <button type="button" class="btn ghost" onclick="closeModal()">Done</button>
        <button type="button" class="btn" onclick="cam()">${ic('camera', 15)}<span>Scan next</span></button>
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
    <div class="c">
      ${CHK}
      <h2 id="modal-title">Check-in Completed</h2>
      <div style="margin-top:8px">
        <strong>${esc(r.name)}</strong>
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
