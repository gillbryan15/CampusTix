/* CampusTix app logic
   Sections: icons, data sync, modal/a11y helpers, navigation, landing page,
   event directory & filters, registration, tickets, organizer workspace, QR scanner. */

const $ = s => document.querySelector(s);
const KEY = 'campustix_profile', LOCAL_STATE_KEY = 'campustix_state_v1', REF_KEY = 'campustix_ref_v1', API = 'api.php', FEE = 0.5;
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
  alert: '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
  chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  folderOpen: '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  clipboard: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  pie: '<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
  settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  logIn: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" x2="3" y1="12" y2="12"/>',
  logOut: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>'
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

let S = { events: [], regs: [], profile: {}, user: null }, server = { events: [], regs: [] }, pending = 0;
try { S.profile = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
const copy = o => JSON.parse(JSON.stringify(o));

function syncProfileFromUser() {
  if (S.user && S.user.role === 'participant') {
    S.profile = {
      name: S.user.name || S.profile.name || '',
      matric: S.user.matric || S.profile.matric || '',
      phone: S.user.phone || S.profile.phone || '',
      email: S.user.email || S.profile.email || ''
    };
    try { localStorage.setItem(KEY, JSON.stringify(S.profile)); } catch (e) {}
  }
}

function diff(c) {
  const old = new Map(server[c].map(x => [x.id, JSON.stringify(x)]));
  const now = new Set(S[c].map(x => x.id));
  return {
    upsert: S[c].filter(x => old.get(x.id) !== JSON.stringify(x)),
    delete: [...old.keys()].filter(id => !now.has(id))
  };
}
function adopt(d) {
  S.events = d.events || [];
  S.regs = d.regs || [];
  if ('user' in d) {
    S.user = d.user || null;
    syncProfileFromUser();
  }
  server = copy({ events: S.events, regs: S.regs });
}

function saveLocalFallback() {
  try { localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify({ events: S.events, regs: S.regs })); } catch (e) {}
}

let lastSaveError = '';
async function save(extra) {
  lastSaveError = '';
  try { localStorage.setItem(KEY, JSON.stringify(S.profile)); } catch (e) {}
  pending++;
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ events: diff('events'), regs: diff('regs'), ...extra }) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      lastSaveError = data.error || ('Request failed (HTTP ' + r.status + ')');
      S.events = copy(server.events);
      S.regs = copy(server.regs);
      pending--;
      toast(lastSaveError);
      return false;
    }
    adopt(data);
    saveLocalFallback();
    pending--;
    return true;
  } catch (e) {
    saveLocalFallback();
    pending--;
    toast('Saved locally in browser storage.');
    return false;
  }
}

async function refreshFromServer() {
  try {
    const d = await (await fetch(API)).json();
    adopt(d);
    return true;
  } catch (e) {
    return false;
  }
}

let shownTicket = null;
async function poll() {
  if (pending) return;
  try {
    const d = await (await fetch(API)).json();
    const userChanged = JSON.stringify(d.user || null) !== JSON.stringify(S.user || null);
    if (userChanged || JSON.stringify([d.events, d.regs]) !== JSON.stringify([server.events, server.regs])) {
      adopt(d);
      if (userChanged) enforceCurrentRoute(true);
      render(true);
      if (shownTicket) {
        const t = S.regs.find(x => x.id === shownTicket);
        if (t && t.in) checkedInView(t);
      }
    }
  } catch (e) {}
}

async function init() {
  captureReferral();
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
  const initial = parseHash(window.location.hash);
  if (initial.tab === 'login') {
    authUI.mode = initial.authMode || 'login';
    authUI.role = initial.authRole || 'participant';
  }
  const resolved = enforceAccess(initial, true);
  role = resolved.role;
  tab = resolved.tab;
  prog.eventId = resolved.eventId;
  prog.folder = resolved.folder;
  syncHistory(true);
  render();
  if (tab === 'gtm_admin') loadGtmAdmin();
  setInterval(poll, 2000);
}

/* ---------- App State & Formatting ---------- */
let role = 'p', tab = 'home', view = null;
let authUI = { mode: 'login', role: 'participant', notice: '' };
let afterAuth = null;
let orgMenuOpen = true;

function toggleOrgMenu() {
  orgMenuOpen = !orgMenuOpen;
  render();
}
let q = '';
let bFilter = { date: '', time: 'all', type: 'all', cert: 'all' };
let sq = '', F = { cat: 'all', st: 'all', sort: 'name', group: true };
let prog = { eventId: null, folder: null, q: '' };
let attFilter = { q: '', st: 'all' };
let dashView = { limit: 6, page: 1 };

function setDashLimit(limit) {
  dashView.limit = limit === 'all' ? 'all' : Number(limit);
  dashView.page = 1;
  render();
}

function setDashPage(page) {
  dashView.page = Math.max(1, page);
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

const SUBFOLDERS = [
  { key: 'overview', label: 'Overview', icon: 'pie', desc: 'Capacity fill, attendance rate, category breakdown, and ticket revenue.' },
  { key: 'participants', label: 'Participants', icon: 'users', desc: 'Searchable attendee roster, category grouping, and CSV export.' },
  { key: 'attendance', label: 'Attendance & Check-in', icon: 'clipboard', desc: 'QR scanner, manual ticket code check-in, and live attendance log.' }
];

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
    syncHistory();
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
  else if (tab !== 'browse') { tab = 'browse'; syncHistory(); render(); }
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

/* ---------- Role Access, Auth Routing, History & Navigation ---------- */
function isOrg() { return !!(S.user && S.user.role === 'organizer'); }
function isPart() { return !!(S.user && S.user.role === 'participant'); }

function safeDecode(s) {
  try { return decodeURIComponent(s); } catch (e) { return s; }
}

function buildHash() {
  if (role === 'p') {
    if (tab === 'gtm_admin') return '#gtm-admin';
    if (tab === 'login') {
      const base = authUI.mode === 'signup' ? '#signup' : '#login';
      return authUI.role === 'organizer' ? base + '/organizer' : base;
    }
    if (tab === 'browse') return '#browse';
    if (tab === 'tickets') return '#tickets';
    return '#home';
  }
  if (tab === 'progress') {
    if (prog.eventId && prog.folder) {
      return '#organizer/progress/' + encodeURIComponent(prog.eventId) + '/' + encodeURIComponent(prog.folder);
    }
    if (prog.eventId) return '#organizer/progress/' + encodeURIComponent(prog.eventId);
    return '#organizer/progress';
  }
  return '#organizer/events';
}

function parseHash(hash) {
  const raw = String(hash || '').replace(/^#\/?/, '').split('?')[0];
  if (!raw || raw === 'home') return { role: 'p', tab: 'home', eventId: null, folder: null };
  const parts = raw.split('/').map(safeDecode);
  if (parts[0] === 'gtm-admin') return { role: 'p', tab: 'gtm_admin', eventId: null, folder: null };
  if (parts[0] === 'login' || parts[0] === 'signup') {
    return {
      role: 'p',
      tab: 'login',
      authMode: parts[0],
      authRole: parts[1] === 'organizer' ? 'organizer' : 'participant',
      eventId: null,
      folder: null
    };
  }
  if (parts[0] === 'browse') return { role: 'p', tab: 'browse', eventId: null, folder: null };
  if (parts[0] === 'tickets') return { role: 'p', tab: 'tickets', eventId: null, folder: null };
  if (parts[0] === 'organizer') {
    if (parts[1] === 'progress') {
      const eventId = parts[2] || null;
      const folder = eventId && parts[3] && SUBFOLDERS.some(x => x.key === parts[3]) ? parts[3] : null;
      return { role: 'o', tab: 'progress', eventId, folder };
    }
    return { role: 'o', tab: 'dash', eventId: null, folder: null };
  }
  return { role: 'p', tab: 'home', eventId: null, folder: null };
}

function enforceAccess(route, silent = false) {
  if (route.role === 'o') {
    if (!S.user) {
      afterAuth = { type: 'route', route };
      authUI = { mode: 'login', role: 'organizer', notice: 'Sign in with an Organizer account to access the Organizer workspace.' };
      return { role: 'p', tab: 'login', eventId: null, folder: null };
    }
    if (!isOrg()) {
      if (!silent) toast('Organizer account required.');
      return { role: 'p', tab: 'home', eventId: null, folder: null };
    }
  }
  if (route.role === 'p' && route.tab === 'tickets') {
    if (!S.user) {
      afterAuth = { type: 'tab', role: 'p', tab: 'tickets' };
      authUI = { mode: 'login', role: 'participant', notice: 'Sign in as a Participant to view your QR tickets.' };
      return { role: 'p', tab: 'login', eventId: null, folder: null };
    }
    if (isOrg()) {
      if (!silent) toast('My tickets is for Participant accounts.');
      return { role: 'o', tab: 'dash', eventId: null, folder: null };
    }
  }
  if (route.role === 'p' && route.tab === 'login' && S.user) {
    return isOrg()
      ? { role: 'o', tab: 'dash', eventId: null, folder: null }
      : { role: 'p', tab: 'home', eventId: null, folder: null };
  }
  return route;
}

function enforceCurrentRoute(silent = false) {
  const cur = { role, tab, eventId: prog.eventId, folder: prog.folder };
  const resolved = enforceAccess(cur, silent);
  if (resolved.role !== cur.role || resolved.tab !== cur.tab) {
    role = resolved.role;
    tab = resolved.tab;
    prog.eventId = resolved.eventId;
    prog.folder = resolved.folder;
    syncHistory(true);
  }
}

function syncHistory(replace = false) {
  const nextHash = buildHash();
  const state = { role, tab, eventId: prog.eventId, folder: prog.folder, authMode: authUI.mode, authRole: authUI.role };
  if (replace) history.replaceState(state, '', nextHash);
  else if (window.location.hash !== nextHash) history.pushState(state, '', nextHash);
}

function applyRoute(route, fromPop = false) {
  const raw = (route && route.role && route.tab) ? route : parseHash(window.location.hash);
  if (raw.tab === 'login') {
    authUI.mode = raw.authMode || 'login';
    authUI.role = raw.authRole || 'participant';
    authUI.notice = '';
  }
  const r = enforceAccess(raw);
  const nextEventId = r.eventId || null;
  const switchingEvent = nextEventId !== prog.eventId;
  role = r.role;
  tab = r.tab;
  view = null;
  prog.eventId = nextEventId;
  prog.folder = r.folder || null;
  if (switchingEvent) {
    sq = '';
    F = { cat: 'all', st: 'all', sort: 'name', group: true };
    attFilter = { q: '', st: 'all' };
  }
  if (fromPop && $('#ov').classList.contains('on')) closeModal();
  closeNav();
  if (r.role !== raw.role || r.tab !== raw.tab) syncHistory(true);
  render();
  if (tab === 'gtm_admin') loadGtmAdmin();
  if (fromPop) window.scrollTo({ top: 0, behavior: 'instant' });
}

window.addEventListener('popstate', e => {
  const route = (e.state && e.state.role && e.state.tab) ? e.state : parseHash(window.location.hash);
  applyRoute(route, true);
});

function setRole(next, targetTab) {
  const desired = { role: next, tab: targetTab || (next === 'p' ? 'home' : 'dash'), eventId: null, folder: null };
  const resolved = enforceAccess(desired);
  role = resolved.role;
  tab = resolved.tab;
  view = null;
  prog = { eventId: resolved.eventId, folder: resolved.folder, q: '' };
  attFilter = { q: '', st: 'all' };
  closeNav();
  syncHistory();
  render();
}
$('#brand-home').onclick = () => setRole(isOrg() ? 'o' : 'p', isOrg() ? 'dash' : 'home');

function goTab(k) {
  const desired = { role, tab: k, eventId: null, folder: null };
  const resolved = enforceAccess(desired);
  role = resolved.role;
  tab = resolved.tab;
  view = null;
  if (tab === 'progress') prog = { eventId: null, folder: null, q: '' };
  if (tab !== 'login') authUI.notice = '';
  closeNav();
  syncHistory();
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function openAuth(mode = 'login', portalRole = 'participant', notice = '') {
  authUI = { mode, role: portalRole, notice };
  role = 'p';
  tab = 'login';
  view = null;
  closeNav();
  syncHistory();
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function openEventFolder(eventId, folder = null) {
  const resolved = enforceAccess({ role: 'o', tab: 'progress', eventId, folder });
  if (resolved.role !== 'o') {
    role = resolved.role; tab = resolved.tab;
    syncHistory(); render(); return;
  }
  const switchingEvent = prog.eventId !== eventId;
  role = 'o';
  tab = 'progress';
  view = null;
  prog.eventId = eventId;
  prog.folder = folder;
  if (switchingEvent) {
    sq = '';
    F = { cat: 'all', st: 'all', sort: 'name', group: true };
    attFilter = { q: '', st: 'all' };
  }
  closeNav();
  syncHistory();
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function goProgRoot() {
  prog.eventId = null;
  prog.folder = null;
  syncHistory();
  render();
}

function goProgUp() {
  if (prog.folder) {
    prog.folder = null;
    syncHistory();
    render();
  } else {
    goProgRoot();
  }
}

function myTicketsList() {
  if (!isPart()) return [];
  const uid = S.user.id || '';
  const m = (S.user.matric || '').toUpperCase();
  return S.regs.filter(r => r.code && ((uid && r.uid === uid) || (m && String(r.matric || '').toUpperCase() === m)));
}

function currentTitle() {
  if (role === 'p') {
    if (tab === 'gtm_admin') return 'GTM Sign-ups';
    if (tab === 'login') return authUI.mode === 'signup' ? 'Create Account' : 'Sign In';
    if (tab === 'home') return 'Home';
    if (tab === 'browse') return 'Browse Events';
    return 'My Tickets';
  }
  if (tab === 'progress') {
    if (prog.eventId) {
      const e = ev(prog.eventId);
      const title = e ? e.title : 'Event';
      if (prog.folder) {
        const sf = SUBFOLDERS.find(x => x.key === prog.folder);
        return `Event Progress / ${title} / ${sf ? sf.label : prog.folder}`;
      }
      return `Event Progress / ${title}`;
    }
    return 'Event Progress';
  }
  return 'My Events';
}

function renderSidebarFoot() {
  const el = $('#sidebar-foot');
  if (!el) return;
  if (!S.user) {
    el.innerHTML = `<div class="side-auth-stack">
      <button type="button" class="btn sm" onclick="afterAuth=null;openAuth('login','participant')">${ic('logIn', 15)}<span>Sign in</span></button>
      <button type="button" class="side-link-btn" onclick="afterAuth=null;openAuth('login','organizer')">Organizer portal</button>
    </div>`;
    return;
  }
  const sub = isOrg() ? (S.user.org || S.user.email) : (S.user.matric || S.user.email);
  el.innerHTML = `
    <div class="acct-card">
      <div class="acct-top">
        <span class="acct-name" title="${esc(S.user.name)}">${esc(S.user.name)}</span>
        <span class="pill ${isOrg() ? 'brand' : 'ok'}" style="font-size:11px;padding:1px 7px">${isOrg() ? 'Organizer' : 'Participant'}</span>
      </div>
      <div class="acct-meta" title="${esc(sub)}">${esc(sub)}</div>
    </div>
    <button type="button" class="btn ghost sm" style="width:100%" onclick="logout()">${ic('logOut', 14)}<span>Sign out</span></button>`;
}

function render(fromPoll = false) {
  const activeId = fromPoll && document.activeElement ? document.activeElement.id : null;
  const selStart = activeId && document.activeElement.selectionStart;

  const ticketCount = myTicketsList().length;
  const topTabs = [
    ['home', 'Home', 'home', null],
    ['browse', 'Browse events', 'compass', S.events.length]
  ];
  if (!isOrg()) topTabs.push(['tickets', 'My tickets', 'ticket', isPart() ? ticketCount : null]);

  let navHtml = topTabs.map(([k, l, icon, count]) => {
    const active = role === 'p' && tab === k;
    return `<button type="button" class="side-tab ${active ? 'on' : ''}" aria-current="${active ? 'page' : 'false'}" onclick="setRole('p','${k}')">
      <span class="side-tab-l">${ic(icon, 16)}<span>${l}</span></span>
      ${count !== null ? `<span class="tab-count">${count}</span>` : ''}
    </button>`;
  }).join('');

  if (isOrg()) {
    const orgTabs = [
      ['dash', 'My events', 'calendar', S.events.length],
      ['progress', 'Event Progress', 'chart', null]
    ];
    navHtml += `<hr class="side-divider">
      <button type="button" class="side-group-btn" aria-expanded="${orgMenuOpen}" onclick="toggleOrgMenu()">
        <span class="side-tab-l">${ic('shield', 15)}<span>Organizer workspace</span></span>
        <span class="side-group-chev">${ic('chevronRight', 15)}</span>
      </button>
      ${orgMenuOpen ? `<div class="side-subnav">${orgTabs.map(([k, l, icon, count]) => {
        const active = role === 'o' && tab === k;
        return `<button type="button" class="side-tab ${active ? 'on' : ''}" aria-current="${active ? 'page' : 'false'}" onclick="setRole('o','${k}')">
          <span class="side-tab-l">${ic(icon, 16)}<span>${l}</span></span>
          ${count !== null ? `<span class="tab-count">${count}</span>` : ''}
        </button>`;
      }).join('')}</div>` : ''}`;
  }

  $('#tabs').innerHTML = navHtml;
  renderSidebarFoot();

  const pageTitle = currentTitle();
  $('#topbar-title').textContent = pageTitle;
  document.title = pageTitle + ' — CampusTix';
  $('#top-search-form').style.display = (role === 'p' && tab !== 'login' && tab !== 'gtm_admin') ? '' : 'none';
  if ($('#top-search').value !== q && document.activeElement !== $('#top-search')) {
    $('#top-search').value = q;
  }

  $('#main').innerHTML = role === 'p'
    ? (tab === 'gtm_admin' ? gtmAdminPage() : tab === 'login' ? authPage() : tab === 'home' ? landing() : tab === 'browse' ? browse() : tickets())
    : (tab === 'progress' ? progressExplorer() : dash());

  if (activeId) {
    const el = document.getElementById(activeId);
    if (el) {
      el.focus();
      if (typeof selStart === 'number' && el.setSelectionRange) el.setSelectionRange(selStart, selStart);
    }
  }
}

/* =========================================================
   AUTHENTICATION PAGE (PARTICIPANT & ORGANIZER PORTALS)
   ========================================================= */
function switchAuthRole(nextRole) {
  authUI.role = nextRole;
  syncHistory(true);
  render();
}

function switchAuthMode(nextMode) {
  authUI.mode = nextMode;
  syncHistory(true);
  render();
}

function togglePw(id, btn) {
  const inp = $('#' + id);
  if (!inp) return;
  const show = inp.type === 'password';
  inp.type = show ? 'text' : 'password';
  btn.textContent = show ? 'Hide' : 'Show';
  btn.setAttribute('aria-pressed', String(show));
}

function fillDemo(portalRole) {
  authUI.mode = 'login';
  authUI.role = portalRole;
  render();
  if (portalRole === 'organizer') {
    $('#a_id').value = 'organizer@campustix.edu';
    $('#a_pw').value = 'organizer123';
  } else {
    $('#a_id').value = 'student@campustix.edu';
    $('#a_pw').value = 'student123';
  }
  $('#a_submit')?.focus();
}

function authPage() {
  const isSignup = authUI.mode === 'signup';
  const isOrgPortal = authUI.role === 'organizer';
  const heading = isSignup
    ? (isOrgPortal ? 'Create Organizer account' : 'Create Participant account')
    : (isOrgPortal ? 'Organizer sign in' : 'Participant sign in');
  const subtitle = isSignup
    ? (isOrgPortal ? 'Publish campus events, manage categories, and scan QR passes.' : 'Register for events and access your QR passes on any device.')
    : (isOrgPortal ? 'Sign in to manage events, attendance, and check-in.' : 'Sign in with your email or matric number to register and view tickets.');

  return `
    <div class="auth-wrap">
      <div class="auth-head">
        <h1>${heading}</h1>
        <p>${subtitle}</p>
      </div>

      ${authUI.notice ? `<div class="auth-notice" role="status">${ic('alert', 16)}<span>${esc(authUI.notice)}</span></div>` : ''}

      <div class="auth-card">
        <div class="auth-role-tabs" role="tablist" aria-label="Account role">
          <button type="button" class="auth-role-tab ${!isOrgPortal ? 'on' : ''}" role="tab" aria-selected="${!isOrgPortal}" onclick="switchAuthRole('participant')">${ic('user', 15)}<span>Participant</span></button>
          <button type="button" class="auth-role-tab ${isOrgPortal ? 'on' : ''}" role="tab" aria-selected="${isOrgPortal}" onclick="switchAuthRole('organizer')">${ic('shield', 15)}<span>Organizer</span></button>
        </div>

        <form id="auth-form" novalidate onsubmit="event.preventDefault();submitAuth()">
          ${isSignup ? `
            <div class="field" style="margin-top:0">
              <label for="a_name">Full name<span class="req">*</span></label>
              <input id="a_name" autocomplete="name" placeholder="${isOrgPortal ? 'Aiman Hakim' : 'Aisyah binti Ahmad'}">
            </div>
            ${!isOrgPortal ? `
              <div class="two">
                <div class="field">
                  <label for="a_matric">Matric number<span class="req">*</span></label>
                  <input id="a_matric" placeholder="BI2312345">
                </div>
                <div class="field">
                  <label for="a_phone">Phone<span class="req">*</span></label>
                  <input id="a_phone" type="tel" autocomplete="tel" placeholder="012-3456789">
                </div>
              </div>` : `
              <div class="field">
                <label for="a_org">Club / Office name</label>
                <input id="a_org" placeholder="e.g. Kelab Informatik / HEP">
              </div>
              <div class="field">
                <label for="a_invite">Organizer invite code<span class="req">*</span></label>
                <input id="a_invite" placeholder="Enter invite code">
                <div class="hint">Required for organizer accounts. Testing code: <span class="mono">CAMPUSTIX-ORG</span></div>
              </div>`}
            <div class="field">
              <label for="a_email">Email<span class="req">*</span></label>
              <input id="a_email" type="email" autocomplete="email" placeholder="name@student.ums.edu.my">
            </div>
            <div class="field">
              <label for="a_channel">How did you hear about CampusTix?</label>
              <select id="a_channel">
                ${['TikTok', 'WhatsApp', 'Instagram', 'WeChat', 'Campus Walk-Up', 'Friend Referral', 'Direct'].map(ch => {
                  const sel = (getSavedReferral().channel || 'Direct') === ch ? 'selected' : '';
                  const lbl = ch === 'Direct' ? 'Direct / Other' : ch;
                  return `<option value="${ch}" ${sel}>${lbl}</option>`;
                }).join('')}
              </select>
            </div>` : `
            <div class="field" style="margin-top:0">
              <label for="a_id">${isOrgPortal ? 'Organizer email' : 'Email or matric number'}<span class="req">*</span></label>
              <input id="a_id" autocomplete="username" placeholder="${isOrgPortal ? 'organizer@campustix.edu' : 'student@campustix.edu or BI2312345'}">
            </div>`}

          <div class="field">
            <label for="a_pw">Password<span class="req">*</span></label>
            <div class="pw-wrap">
              <input id="a_pw" type="password" autocomplete="${isSignup ? 'new-password' : 'current-password'}" placeholder="${isSignup ? 'At least 6 characters' : 'Enter your password'}">
              <button type="button" class="pw-toggle" aria-pressed="false" onclick="togglePw('a_pw', this)">Show</button>
            </div>
          </div>

          <div id="auth-err" class="form-alert" role="alert"></div>

          <button id="a_submit" type="submit" class="btn auth-submit">
            ${isSignup ? (isOrgPortal ? 'Create Organizer account' : 'Create Participant account') : (isOrgPortal ? 'Sign in to Organizer portal' : 'Sign in as Participant')}
          </button>
        </form>

        <div class="auth-switch">
          ${isSignup
            ? `Already have an account? <button type="button" class="text-link" onclick="switchAuthMode('login')">Sign in</button>`
            : `New to CampusTix? <button type="button" class="text-link" onclick="switchAuthMode('signup')">Create ${isOrgPortal ? 'organizer' : 'participant'} account</button>`}
        </div>
      </div>

      ${!isSignup ? `
        <div class="demo-box">
          <div class="demo-title">Demo accounts</div>
          <div class="demo-row">
            <div class="demo-creds">
              <strong>Participant</strong>
              <span>student@campustix.edu / student123</span>
            </div>
            <button type="button" class="btn ghost sm" onclick="fillDemo('participant')">Fill</button>
          </div>
          <div class="demo-row">
            <div class="demo-creds">
              <strong>Organizer</strong>
              <span>organizer@campustix.edu / organizer123</span>
            </div>
            <button type="button" class="btn ghost sm" onclick="fillDemo('organizer')">Fill</button>
          </div>
        </div>` : ''}
    </div>`;
}

async function submitAuth() {
  const errEl = $('#auth-err'), btn = $('#a_submit');
  const showErr = m => { errEl.innerHTML = `${ic('alert', 16)}<span>${esc(m)}</span>`; };
  errEl.textContent = '';

  const isSignup = authUI.mode === 'signup';
  const payload = isSignup
    ? {
        role: authUI.role,
        name: ($('#a_name')?.value || '').trim(),
        email: ($('#a_email')?.value || '').trim(),
        password: $('#a_pw')?.value || '',
        matric: ($('#a_matric')?.value || '').trim(),
        phone: ($('#a_phone')?.value || '').trim(),
        org: ($('#a_org')?.value || '').trim(),
        inviteCode: ($('#a_invite')?.value || '').trim(),
        channel: ($('#a_channel')?.value || getSavedReferral().channel || 'Direct').trim(),
        utmSource: getSavedReferral().raw || ''
      }
    : {
        role: authUI.role,
        identifier: ($('#a_id')?.value || '').trim(),
        password: $('#a_pw')?.value || ''
      };

  if (btn) btn.disabled = true;
  try {
    const res = await fetch(API + '?action=' + (isSignup ? 'signup' : 'login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      showErr(data.error || 'Authentication failed.');
      if (btn) btn.disabled = false;
      return;
    }

    S.user = data.user;
    syncProfileFromUser();
    authUI.notice = '';
    await refreshFromServer();

    const pendingAction = afterAuth;
    afterAuth = null;

    if (S.user.role === 'organizer') {
      if (pendingAction && pendingAction.type === 'route' && pendingAction.route.role === 'o') {
        applyRoute(pendingAction.route);
      } else {
        setRole('o', 'dash');
      }
      toast(`Welcome, ${S.user.name}`);
      return;
    }

    // Participant post-auth redirect
    if (pendingAction && pendingAction.type === 'reg') {
      role = 'p'; tab = 'browse';
      syncHistory(true);
      render();
      toast(`Signed in as ${S.user.name}`);
      if (ev(pendingAction.eventId)) reg(pendingAction.eventId);
      return;
    }
    if (pendingAction && pendingAction.type === 'tab') {
      role = 'p'; tab = pendingAction.tab;
      syncHistory(true);
      render();
      toast(`Signed in as ${S.user.name}`);
      return;
    }
    setRole('p', 'home');
    toast(`Welcome, ${S.user.name}`);
  } catch (e) {
    showErr('Cannot reach the server. Make sure PHP/XAMPP is running.');
    if (btn) btn.disabled = false;
  }
}

async function logout() {
  try { await fetch(API + '?action=logout', { method: 'POST' }); } catch (e) {}
  S.user = null;
  afterAuth = null;
  authUI = { mode: 'login', role: 'participant', notice: '' };
  await refreshFromServer();
  role = 'p';
  tab = 'home';
  view = null;
  prog = { eventId: null, folder: null, q: '' };
  closeNav();
  syncHistory(true);
  render();
  toast('Signed out');
}

/* =========================================================
   LANDING PAGE (CONCISE HERO + HOW IT WORKS + 3 FEATURED)
   ========================================================= */
function landing() {
  const preview = [...S.events]
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 3);

  const secondaryCta = isOrg()
    ? `<button type="button" class="btn ghost" onclick="setRole('o','dash')">Organizer workspace</button>`
    : isPart()
      ? `<button type="button" class="btn ghost" onclick="goTab('tickets')">My tickets</button>`
      : `<button type="button" class="btn ghost" onclick="afterAuth=null;openAuth('login','participant')">Sign in</button>`;

  return `
    <section class="hero">
      <p class="hero-kicker">Campus Event Ticketing</p>
      <h1>Every campus event. One QR pass.</h1>
      <p class="hero-lead">Browse upcoming runs, workshops, hackathons, and cultural nights across campus. Register in under a minute and check in at the door without paper lists.</p>
      <div class="hero-actions">
        <button type="button" class="btn" onclick="goTab('browse')">Browse events ${ic('arrowRight', 16)}</button>
        ${secondaryCta}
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
  return `<div class="event-media">${inner}${badgeHtml ? `<div class="media-badges">${badgeHtml}</div>` : ''}</div>`;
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
  const e = ev(id);
  if (!e) return;
  if (!S.user) {
    afterAuth = { type: 'reg', eventId: id };
    openAuth('login', 'participant', `Sign in as a Participant to register for ${e.title}.`);
    return;
  }
  if (!isPart()) {
    toast('Sign in with a Participant account to register for events.');
    return;
  }
  const p = {
    name: S.user.name || S.profile.name || '',
    matric: S.user.matric || S.profile.matric || '',
    phone: S.user.phone || S.profile.phone || '',
    email: S.user.email || S.profile.email || ''
  };
  const cs = catsOf(e);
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
      uid: S.user ? S.user.id : '',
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
    const ok = await save();
    if (!ok && lastSaveError) {
      closeModal();
      render();
      return;
    }
    const saved = S.regs.find(x => x.id === r.id) || r;
    done(saved, true);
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

function tickets() {
  if (!isPart()) {
    return `<div class="empty">
      <h3>Sign in required</h3>
      <p>Sign in with a Participant account to view your QR passes.</p>
      <button type="button" class="btn sm" onclick="afterAuth={type:'tab',role:'p',tab:'tickets'};openAuth('login','participant')">Sign in</button>
    </div>`;
  }
  const m = (S.user.matric || '').toUpperCase();
  const L = myTicketsList();

  const header = `
    <section class="page-head">
      <div>
        <h1>My Tickets</h1>
        <p>Signed in as <strong>${esc(S.user.name)}</strong> · <span class="mono">${esc(m)}</span></p>
      </div>
    </section>`;

  if (!L.length) {
    return header + `<div class="empty">
      <h3>No tickets yet</h3>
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
  const total = S.events.length;
  const perPage = dashView.limit === 'all' ? Math.max(1, total) : dashView.limit;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  dashView.page = Math.min(Math.max(1, dashView.page), totalPages);
  const startIdx = dashView.limit === 'all' ? 0 : (dashView.page - 1) * perPage;
  const shown = dashView.limit === 'all' ? S.events : S.events.slice(startIdx, startIdx + perPage);
  const rangeText = total
    ? (dashView.limit === 'all'
      ? `Showing all ${total} event${total === 1 ? '' : 's'}`
      : `Showing ${startIdx + 1}–${startIdx + shown.length} of ${total} events`)
    : 'No events';

  return `
    <section class="page-head">
      <div>
        <h1>My Events</h1>
        <p>Manage event listings, scan participant QR passes, or view attendance.</p>
      </div>
      <button type="button" class="btn" onclick="eventForm()">${ic('plus', 16)}<span>Create event</span></button>
    </section>

    ${total ? `
      <div class="dash-toolbar">
        <span class="dir-count">${rangeText}</span>
        <div class="dash-view-ctrl">
          <span class="dash-view-label">Show</span>
          <div class="att-pills" role="group" aria-label="Events per page">
            <button type="button" class="att-pill ${dashView.limit === 3 ? 'on' : ''}" aria-pressed="${dashView.limit === 3}" onclick="setDashLimit(3)">3</button>
            <button type="button" class="att-pill ${dashView.limit === 6 ? 'on' : ''}" aria-pressed="${dashView.limit === 6}" onclick="setDashLimit(6)">6</button>
            <button type="button" class="att-pill ${dashView.limit === 'all' ? 'on' : ''}" aria-pressed="${dashView.limit === 'all'}" onclick="setDashLimit('all')">All</button>
          </div>
        </div>
      </div>

      <div class="grid">${shown.map(e => `
        <article class="card">
          ${eventMediaHtml(e, '')}
          <div class="cb">
            <h3>${esc(e.title)}</h3>
            <div class="meta-list">
              <div class="meta-item">${ic('calendar', 14)}<span>${fmt(e.date)}</span></div>
              <div class="meta-item">${ic('pin', 14)}<span>${esc(e.venue)}</span></div>
            </div>
            <div class="row card-foot">
              <div class="card-foot-actions">
                <button type="button" class="btn ghost sm" onclick="openEventFolder('${e.id}', 'participants')">${ic('users', 15)}<span>Participants</span></button>
                <button type="button" class="btn sm" onclick="openEventFolder('${e.id}', 'attendance')" title="Open Attendance &amp; QR Check-in">${ic('camera', 15)}<span>Scan</span></button>
              </div>
              <button type="button" class="btn ghost sm icon-btn" onclick="eventSettings('${e.id}')" aria-label="Manage ${esc(e.title)}" title="Manage event">${ic('settings', 16)}</button>
            </div>
          </div>
        </article>
      `).join('')}</div>

      ${dashView.limit !== 'all' && totalPages > 1 ? `
        <div class="dash-pager">
          <button type="button" class="btn ghost sm" ${dashView.page <= 1 ? 'disabled' : ''} onclick="setDashPage(${dashView.page - 1})">Previous</button>
          <span>Page ${dashView.page} of ${totalPages}</span>
          <button type="button" class="btn ghost sm" ${dashView.page >= totalPages ? 'disabled' : ''} onclick="setDashPage(${dashView.page + 1})">Next</button>
        </div>` : ''}
    ` : `<div class="empty">
      <h3>No events yet</h3>
      <p>Create your first event to start accepting registrations.</p>
      <button type="button" class="btn sm" onclick="eventForm()">${ic('plus', 15)}<span>Create event</span></button>
    </div>`}`;
}

function eventSettings(id) {
  const e = ev(id);
  if (!e) return;
  const regCount = S.regs.filter(r => r.eid === id).length;
  open(`
    ${modalHeader('Manage event', esc(e.title))}
    <div class="summary-box">
      <div class="summary-row"><span>Date</span><span>${fmt(e.date)}</span></div>
      <div class="summary-row"><span>Venue</span><span>${esc(e.venue)}</span></div>
      <div class="summary-row"><span>Price</span><span>${priceLabel(e)}</span></div>
      <div class="summary-row"><span>Capacity</span><span>${regCount} / ${e.cap}</span></div>
      <div class="summary-row"><span>Certificate</span><span>${e.cert ? 'Included' : 'None'}</span></div>
    </div>
    <div class="settings-actions">
      <div class="settings-box">
        <div>
          <h3>Edit event</h3>
          <p>Update title, schedule, venue, cover image, categories, or capacity.</p>
        </div>
        <button type="button" class="btn sm" onclick="eventForm('${e.id}')">${ic('edit', 14)}<span>Edit</span></button>
      </div>
      <div class="settings-box danger">
        <div>
          <h3>Delete event</h3>
          <p>Permanently remove this event${regCount ? ` and its ${regCount} registration${regCount === 1 ? '' : 's'}` : ''}.</p>
        </div>
        <button type="button" class="btn danger sm" onclick="confirmDelete('${e.id}')">${ic('trash', 14)}<span>Delete</span></button>
      </div>
    </div>
  `, 'modal-title');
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
  if (!isOrg()) { toast('Organizer sign-in required.'); return; }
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
  if (!isOrg()) { toast('Organizer sign-in required.'); return; }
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
  if (!isOrg()) { toast('Organizer sign-in required.'); return; }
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
  if (!isOrg()) { toast('Organizer sign-in required.'); return; }
  S.events = S.events.filter(e => e.id !== id);
  S.regs = S.regs.filter(r => r.eid !== id);
  if (prog.eventId === id) {
    prog.eventId = null;
    prog.folder = null;
    syncHistory(true);
  }
  closeModal();
  save();
  render();
  toast('Event deleted');
}

/* ---------- Organizer Event Progress Directory Explorer ---------- */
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
  const e = ev(prog.eventId);
  const box = $('#part-list');
  if (e && box) box.innerHTML = detailBodyHtml(e);
}

function updateProgSearch(val) {
  prog.q = val;
  const box = $('#prog-folders');
  if (box) box.innerHTML = progFoldersHtml();
  const cnt = $('#prog-folder-count');
  if (cnt) {
    const matching = filteredProgEvents().length;
    cnt.textContent = `${matching} event folder${matching === 1 ? '' : 's'}`;
  }
}

function filteredProgEvents() {
  const term = prog.q.trim().toLowerCase();
  if (!term) return S.events;
  return S.events.filter(e =>
    (e.title + ' ' + e.venue + ' ' + (e.desc || '')).toLowerCase().includes(term)
  );
}

function progFoldersHtml() {
  const list = filteredProgEvents();
  if (!S.events.length) {
    return `<div class="empty">
      <h3>No event folders yet</h3>
      <p>Create an event in My Events to inspect its progress directory.</p>
      <button type="button" class="btn sm" onclick="goTab('dash')">Go to My Events</button>
    </div>`;
  }
  if (!list.length) {
    return `<div class="empty">
      <h3>No folders match "${esc(prog.q)}"</h3>
      <p>Clear the folder filter to view all ${S.events.length} events.</p>
      <button type="button" class="btn ghost sm" onclick="prog.q='';render()">Clear search</button>
    </div>`;
  }
  return `<div class="folder-grid">${list.map(e => {
    const R = S.regs.filter(r => r.eid === e.id);
    const A = R.filter(r => r.in).length;
    const fillPct = Math.min(100, Math.round((R.length / Math.max(1, e.cap)) * 100));
    const attPct = R.length ? Math.round((A / R.length) * 100) : 0;
    return `<button type="button" class="folder-card" onclick="openEventFolder('${e.id}', null)">
      <div class="folder-head">
        <span class="folder-ic" aria-hidden="true">${ic('folder', 20)}</span>
        <span class="pill">3 folders</span>
      </div>
      <div class="folder-title">${esc(e.title)}</div>
      <div class="meta-list">
        <div class="meta-item">${ic('calendar', 14)}<span>${fmt(e.date)}</span></div>
        <div class="meta-item">${ic('pin', 14)}<span>${esc(e.venue)}</span></div>
      </div>
      <div class="folder-foot">
        <div class="cap-head"><span>${R.length} / ${e.cap} registered</span><strong>${A} checked in (${attPct}%)</strong></div>
        <div class="progress" aria-hidden="true"><div class="progress-fill ${fillPct >= 100 ? 'full' : ''}" style="width:${fillPct}%"></div></div>
      </div>
    </button>`;
  }).join('')}</div>`;
}

function progBreadcrumb(e, folderObj) {
  return `<div class="dir-top-row">
    <div class="dir-bar">
      <div class="dir-crumbs">
        <nav class="crumb-trail" aria-label="Directory path">
          <button type="button" class="crumb-btn" onclick="goProgRoot()">Event Progress</button>
          ${e ? `<span class="crumb-sep" aria-hidden="true">${ic('chevronRight', 14)}</span>
            ${folderObj
              ? `<button type="button" class="crumb-btn" onclick="openEventFolder('${e.id}', null)">${esc(e.title)}</button>`
              : `<span class="crumb-current" aria-current="location">${esc(e.title)}</span>`}` : ''}
          ${folderObj ? `<span class="crumb-sep" aria-hidden="true">${ic('chevronRight', 14)}</span>
            <span class="crumb-current" aria-current="location">${esc(folderObj.label)}</span>` : ''}
        </nav>
      </div>
      ${e && folderObj ? `<div class="dir-siblings" role="navigation" aria-label="Event subfolders">
        ${SUBFOLDERS.map(sf => `<button type="button" class="dir-sib ${sf.key === folderObj.key ? 'on' : ''}" onclick="openEventFolder('${e.id}', '${sf.key}')">${ic(sf.icon, 13)}<span>${esc(sf.label)}</span></button>`).join('')}
      </div>` : ''}
    </div>
    <button type="button" class="circle-back-btn" onclick="goProgUp()" aria-label="Go back" title="Go back">${ic('back', 18)}</button>
  </div>`;
}

function progressRoot() {
  const totalRegs = S.regs.length;
  const totalIn = S.regs.filter(r => r.in).length;
  const rate = totalRegs ? Math.round((totalIn / totalRegs) * 100) : 0;
  const matching = filteredProgEvents().length;

  return `
    <section class="page-head">
      <div>
        <h1>Event Progress</h1>
        <p>Open an event folder to inspect overview metrics, participant lists, and check-in attendance.</p>
      </div>
    </section>

    <div class="stats">
      <div class="stat"><div class="stat-label">Events</div><b>${S.events.length}</b></div>
      <div class="stat"><div class="stat-label">Registered</div><b>${totalRegs}</b></div>
      <div class="stat"><div class="stat-label">Checked in</div><b>${totalIn}</b></div>
      <div class="stat"><div class="stat-label">Attendance</div><b>${rate}%</b></div>
    </div>

    <div class="dir-toolbar">
      <div class="dir-count" id="prog-folder-count">${matching} event folder${matching === 1 ? '' : 's'}</div>
      <div class="search-wrap" style="max-width:300px">
        <span class="search-ic">${ic('search', 16)}</span>
        <input id="prog-q" type="search" placeholder="Filter event folders…" aria-label="Filter event folders" value="${esc(prog.q)}" oninput="updateProgSearch(this.value)">
      </div>
    </div>

    <div id="prog-folders">${progFoldersHtml()}</div>`;
}

function progressEventDir(e) {
  const all = S.regs.filter(r => r.eid === e.id);
  const A = all.filter(r => r.in).length;
  const fillPct = Math.min(100, Math.round((all.length / Math.max(1, e.cap)) * 100));
  const sales = all.reduce((s, r) => s + (r.paid ? (r.price ?? e.price) : 0), 0);
  const badges = {
    overview: `${fillPct}% filled · ${rmMoney(sales)}`,
    participants: `${all.length} registered`,
    attendance: `${A} / ${all.length} checked in`
  };

  return `
    ${progBreadcrumb(e, null)}

    <section class="dir-event-head">
      <div class="dir-event-meta">
        <span class="folder-ic lg" aria-hidden="true">${ic('folderOpen', 22)}</span>
        <div>
          <h1>${esc(e.title)}</h1>
          <p>${fmt(e.date)} · ${esc(e.venue)}${e.cert ? ' · Certificate included' : ''}</p>
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn ghost sm" onclick="eventForm('${e.id}')">${ic('edit', 14)}<span>Edit event</span></button>
      </div>
    </section>

    <div class="folder-grid sub">
      ${SUBFOLDERS.map(sf => `
        <button type="button" class="folder-card sub-folder" onclick="openEventFolder('${e.id}', '${sf.key}')">
          <div class="folder-head">
            <span class="folder-ic" aria-hidden="true">${ic(sf.icon, 19)}</span>
            <span class="pill brand">${esc(badges[sf.key])}</span>
          </div>
          <div class="folder-title">${esc(sf.label)}</div>
          <p class="folder-desc">${esc(sf.desc)}</p>
        </button>
      `).join('')}
    </div>`;
}

function renderOverviewFolder(e, sf) {
  const all = S.regs.filter(r => r.eid === e.id);
  const A = all.filter(r => r.in).length;
  const pendingCount = all.length - A;
  const fillPct = Math.min(100, Math.round((all.length / Math.max(1, e.cap)) * 100));
  const attPct = all.length ? Math.round((A / all.length) * 100) : 0;
  const sales = all.reduce((s, r) => s + (r.paid ? (r.price ?? e.price) : 0), 0);

  const catMap = new Map();
  catsOf(e).forEach(c => catMap.set(c.name, { name: c.name, price: Number(c.price) || 0, reg: 0, inCount: 0, sales: 0 }));
  all.forEach(r => {
    const name = rc(r);
    if (!catMap.has(name)) catMap.set(name, { name, price: Number(r.price ?? e.price) || 0, reg: 0, inCount: 0, sales: 0 });
    const row = catMap.get(name);
    row.reg += 1;
    if (r.in) row.inCount += 1;
    if (r.paid) row.sales += Number(r.price ?? e.price) || 0;
  });
  const catRows = [...catMap.values()];

  return `
    ${progBreadcrumb(e, sf)}

    <section class="page-head">
      <div>
        <h1>Overview</h1>
        <p>${esc(e.title)} · ${fmt(e.date)} · ${esc(e.venue)}</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn ghost sm" onclick="csv('all')">${ic('download', 15)}<span>Export CSV</span></button>
        <button type="button" class="btn sm" onclick="openEventFolder('${e.id}', 'attendance')">${ic('qr', 15)}<span>Open Check-in</span></button>
      </div>
    </section>

    <div class="stats">
      <div class="stat"><div class="stat-label">Registered</div><b>${all.length} <span class="mut" style="font-size:15px;font-weight:500">/ ${e.cap}</span></b></div>
      <div class="stat"><div class="stat-label">Checked in</div><b>${A}</b></div>
      <div class="stat"><div class="stat-label">Not yet in</div><b>${pendingCount}</b></div>
      <div class="stat"><div class="stat-label">Ticket sales</div><b>${rmMoney(sales)}</b></div>
    </div>

    <section class="panel" aria-label="Progress meters">
      <h2 class="panel-title">${ic('chart', 17)}<span>Progress Summary</span></h2>
      <div class="meter-list">
        <div class="meter-row">
          <div class="cap-head"><span>Registration capacity</span><strong>${all.length} / ${e.cap} (${fillPct}%)</strong></div>
          <div class="progress" aria-hidden="true"><div class="progress-fill ${fillPct >= 100 ? 'full' : ''}" style="width:${fillPct}%"></div></div>
        </div>
        <div class="meter-row">
          <div class="cap-head"><span>Door attendance</span><strong>${A} / ${all.length} (${attPct}%)</strong></div>
          <div class="progress" aria-hidden="true"><div class="progress-fill" style="width:${attPct}%"></div></div>
        </div>
      </div>
    </section>

    <section class="panel" aria-label="Category breakdown">
      <h2 class="panel-title">${ic('ticket', 17)}<span>Category Breakdown</span></h2>
      <div class="tw">
        <table>
          <thead><tr><th>Category</th><th>Price</th><th>Registered</th><th>Checked in</th><th>Attendance</th><th style="text-align:right">Ticket sales</th></tr></thead>
          <tbody>${catRows.map(c => {
            const cAtt = c.reg ? Math.round((c.inCount / c.reg) * 100) : 0;
            return `<tr>
              <td><span class="td-name">${esc(c.name)}</span></td>
              <td>${rm(c.price)}</td>
              <td>${c.reg}</td>
              <td>${c.inCount}</td>
              <td><span class="pill ${c.inCount ? 'ok' : ''}">${cAtt}%</span></td>
              <td style="text-align:right;font-variant-numeric:tabular-nums">${rmMoney(c.sales)}</td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </div>
    </section>`;
}

function renderParticipantsFolder(e, sf) {
  const all = S.regs.filter(r => r.eid === e.id);
  const names = [...new Set([...catsOf(e).map(c => c.name), ...all.map(rc)])];
  const sel = (k, label, opts) => `<select aria-label="${label}" onchange="F.${k}=this.value;render()">${opts.map(([v, l]) => `<option value="${esc(v)}" ${F[k] === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;

  return `
    ${progBreadcrumb(e, sf)}

    <section class="page-head">
      <div>
        <h1>Participants</h1>
        <p>${esc(e.title)} · ${all.length} registered participant${all.length === 1 ? '' : 's'}</p>
      </div>
      <button type="button" class="btn ghost sm" onclick="csv()">${ic('download', 15)}<span>Export CSV</span></button>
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

function attendanceListHtml(e) {
  const term = attFilter.q.trim().toLowerCase();
  const multiCat = catsOf(e).length > 1 || new Set(S.regs.filter(r => r.eid === e.id).map(rc)).size > 1;
  const rows = S.regs
    .filter(r =>
      r.eid === e.id &&
      (attFilter.st === 'all' || (attFilter.st === 'in') === !!r.in) &&
      (!term || (r.name + ' ' + r.matric + ' ' + r.code).toLowerCase().includes(term))
    )
    .sort((a, b) => (b.in || 0) - (a.in || 0) || a.name.localeCompare(b.name));

  if (!rows.length) {
    return `<div class="empty" style="padding:28px 16px"><h3>No attendance records match</h3><p>Adjust the status filter or search query.</p></div>`;
  }

  return `<div class="tw"><table>
    <thead><tr><th>Participant</th><th>Matric</th>${multiCat ? '<th>Category</th>' : ''}<th>Ticket Code</th><th>Status</th><th style="text-align:right">Action</th></tr></thead>
    <tbody>${rows.map(r => `<tr>
      <td><div class="td-name">${esc(r.name)}</div><div class="td-sub">${esc(r.email)}</div></td>
      <td class="mono">${esc(r.matric)}</td>
      ${multiCat ? `<td><span class="cat-tag">${esc(rc(r))}</span></td>` : ''}
      <td class="mono">${esc(r.code)}</td>
      <td><span class="pill ${r.in ? 'ok' : ''}">${r.in ? ic('check', 13) + ' Hadir ' + fmtTime(r.in) : ic('clock', 13) + ' Pending'}</span></td>
      <td style="text-align:right"><button type="button" class="btn ${r.in ? 'ghost' : 'soft'} sm" onclick="tog('${r.id}')">${r.in ? 'Undo' : 'Check in'}</button></td>
    </tr>`).join('')}</tbody>
  </table></div>`;
}

function updateAttSearch(val) {
  attFilter.q = val;
  const e = ev(prog.eventId);
  const box = $('#att-list');
  if (e && box) box.innerHTML = attendanceListHtml(e);
}

function setAttStatus(st) {
  attFilter.st = st;
  render();
}

function renderAttendanceFolder(e, sf) {
  const all = S.regs.filter(r => r.eid === e.id);
  const A = all.filter(r => r.in).length;
  const P = all.length - A;
  const attPct = all.length ? Math.round((A / all.length) * 100) : 0;

  return `
    ${progBreadcrumb(e, sf)}

    <section class="page-head">
      <div>
        <h1>Attendance &amp; Check-in</h1>
        <p>${esc(e.title)} · Live door check-in and attendance log</p>
      </div>
      <button type="button" class="btn ghost sm" onclick="csv('all')">${ic('download', 15)}<span>Export CSV</span></button>
    </section>

    <section class="panel" aria-label="Attendance progress">
      <div class="cap-head" style="margin-bottom:8px;font-size:13px">
        <span><strong>${A}</strong> checked in · <strong>${P}</strong> pending (${all.length} registered)</span>
        <strong>${attPct}% attendance</strong>
      </div>
      <div class="progress" style="height:8px" aria-hidden="true"><div class="progress-fill" style="width:${attPct}%"></div></div>
    </section>

    <section class="panel" aria-label="Check-in station">
      <h2 class="panel-title">${ic('qr', 17)}<span>Check-in Station</span></h2>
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
      <div class="att-pills" role="group" aria-label="Attendance status filter">
        <button type="button" class="att-pill ${attFilter.st === 'all' ? 'on' : ''}" onclick="setAttStatus('all')">All (${all.length})</button>
        <button type="button" class="att-pill ${attFilter.st === 'in' ? 'on' : ''}" onclick="setAttStatus('in')">Checked in (${A})</button>
        <button type="button" class="att-pill ${attFilter.st === 'out' ? 'on' : ''}" onclick="setAttStatus('out')">Not yet in (${P})</button>
      </div>
      <div class="search-wrap">
        <span class="search-ic">${ic('search', 16)}</span>
        <input id="att-q" type="search" placeholder="Search name, matric or ticket code…" aria-label="Search attendance" value="${esc(attFilter.q)}" oninput="updateAttSearch(this.value)">
      </div>
    </div>

    <div id="att-list">${attendanceListHtml(e)}</div>`;
}

function progressExplorer() {
  if (!prog.eventId) return progressRoot();
  const e = ev(prog.eventId);
  if (!e) {
    prog.eventId = null;
    prog.folder = null;
    syncHistory(true);
    return progressRoot();
  }
  if (!prog.folder) return progressEventDir(e);
  const sf = SUBFOLDERS.find(x => x.key === prog.folder);
  if (!sf) {
    prog.folder = null;
    syncHistory(true);
    return progressEventDir(e);
  }
  if (sf.key === 'overview') return renderOverviewFolder(e, sf);
  if (sf.key === 'attendance') return renderAttendanceFolder(e, sf);
  return renderParticipantsFolder(e, sf);
}

function csv(mode) {
  const e = ev(prog.eventId);
  if (!e) return;
  const list = mode === 'all'
    ? S.regs.filter(r => r.eid === e.id).sort((a, b) => (b.in || 0) - (a.in || 0) || a.name.localeCompare(b.name))
    : visible(e);
  const qv = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const rows = [['Name', 'Matric', 'Phone', 'Email', 'Group', 'Price (RM)', 'Attendance', 'Check-in time']]
    .concat(list.map(r => [r.name, r.matric, r.phone, r.email, rc(r), r.price ?? e.price, r.in ? 'Hadir' : 'Absent', r.in ? new Date(r.in).toLocaleString('en-MY') : '']));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(l => l.map(qv).join(',')).join('\n')], { type: 'text/csv' }));
  a.download = e.title.replace(/\W+/g, '_') + (mode === 'all' ? '_attendance.csv' : '_participants.csv');
  a.click();
  URL.revokeObjectURL(a.href);
  toast('CSV exported');
}

function tog(id) {
  if (!isOrg()) { toast('Organizer sign-in required.'); return; }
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
  const r = S.regs.find(x => x.code === c && x.eid === prog.eventId);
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
  if (!isOrg()) { toast('Organizer sign-in required.'); return; }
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

/* =========================================================
   GTM REFERRAL ATTRIBUTION & PRIVATE TEAM DASHBOARD (#gtm-admin)
   ========================================================= */
const GTM_CHANNELS = ['TikTok', 'WhatsApp', 'Instagram', 'WeChat', 'Campus Walk-Up', 'Friend Referral', 'Direct'];
let gtmState = { loading: false, checked: false, authenticated: false, data: null, error: '', q: '', role: 'all', channel: 'all', showLinks: false };

function normalizeRefChannel(raw) {
  const k = String(raw || '').trim().toLowerCase();
  if (!k) return 'Direct';
  const map = {
    tiktok: 'TikTok', tt: 'TikTok',
    instagram: 'Instagram', ig: 'Instagram', reels: 'Instagram',
    whatsapp: 'WhatsApp', wa: 'WhatsApp', ws: 'WhatsApp',
    wechat: 'WeChat', wc: 'WeChat', weixin: 'WeChat',
    walkup: 'Campus Walk-Up', 'walk-up': 'Campus Walk-Up', campus: 'Campus Walk-Up', booth: 'Campus Walk-Up', f2f: 'Campus Walk-Up',
    referral: 'Friend Referral', friend: 'Friend Referral', club: 'Friend Referral',
    direct: 'Direct'
  };
  return map[k] || 'Direct';
}

function captureReferral() {
  try {
    const searchParams = new URLSearchParams(window.location.search || '');
    const hashQuery = (window.location.hash || '').includes('?') ? window.location.hash.split('?')[1] : '';
    const hashParams = new URLSearchParams(hashQuery);
    const raw = (searchParams.get('ref') || searchParams.get('utm_source') || hashParams.get('ref') || hashParams.get('utm_source') || '').trim();
    if (raw) {
      localStorage.setItem(REF_KEY, JSON.stringify({ raw, channel: normalizeRefChannel(raw), at: Date.now() }));
    }
  } catch (e) {}
}

function getSavedReferral() {
  try {
    const parsed = JSON.parse(localStorage.getItem(REF_KEY) || 'null');
    if (parsed && parsed.channel) return parsed;
  } catch (e) {}
  return { raw: '', channel: 'Direct' };
}

async function loadGtmAdmin(force = false) {
  if (gtmState.loading && !force) return;
  gtmState.loading = true;
  gtmState.error = '';
  render();
  try {
    const sess = await (await fetch(API + '?action=gtm_session')).json();
    gtmState.checked = true;
    gtmState.authenticated = !!sess.authenticated;
    if (gtmState.authenticated) {
      const res = await fetch(API + '?action=gtm_stats');
      const data = await res.json();
      if (!res.ok) {
        gtmState.authenticated = false;
        gtmState.error = data.error || 'Could not load dashboard.';
      } else {
        gtmState.data = data;
      }
    }
  } catch (e) {
    gtmState.error = 'Could not connect to CampusTix API.';
  } finally {
    gtmState.loading = false;
    render();
  }
}

async function submitGtmUnlock() {
  const inp = $('#gtm-pin');
  const errEl = $('#gtm-err');
  const passcode = (inp?.value || '').trim();
  if (!passcode) { if (errEl) errEl.textContent = 'Enter your team admin passcode.'; return; }
  if (errEl) errEl.textContent = '';
  try {
    const res = await fetch(API + '?action=gtm_auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      if (errEl) errEl.innerHTML = `${ic('alert', 16)}<span>${esc(data.error || 'Incorrect passcode.')}</span>`;
      return;
    }
    gtmState.authenticated = true;
    toast('Team GTM dashboard unlocked.');
    await loadGtmAdmin(true);
  } catch (e) {
    if (errEl) errEl.textContent = 'Connection error. Please try again.';
  }
}

async function lockGtmAdmin() {
  try { await fetch(API + '?action=gtm_logout', { method: 'POST' }); } catch (e) {}
  gtmState.authenticated = false;
  gtmState.data = null;
  toast('Dashboard locked.');
  render();
}

function setGtmFilter(key, val) {
  gtmState[key] = val;
  render();
}

function copyTrackedLink(refSlug, label) {
  const base = window.location.origin + window.location.pathname.replace(/index\.html$/, '');
  const url = `${base}?ref=${encodeURIComponent(refSlug)}#signup`;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => toast(`Copied ${label} link!`)).catch(() => prompt('Copy tracked link:', url));
  } else {
    prompt('Copy tracked link:', url);
  }
}

function gtmAdminPage() {
  if (!gtmState.authenticated) {
    return `
      <div class="auth-wrap">
        <div class="auth-head">
          <h1>CampusTix GTM Sign-ups</h1>
          <p>Private KT34302 Go-To-Market Sprint tracker for the CampusTix team.</p>
        </div>
        <div class="auth-card">
          <form onsubmit="event.preventDefault();submitGtmUnlock()">
            <div class="field" style="margin-top:0">
              <label for="gtm-pin">Team admin passcode<span class="req">*</span></label>
              <div class="pw-wrap">
                <input id="gtm-pin" type="password" autocomplete="current-password" placeholder="Enter team passcode">
                <button type="button" class="pw-toggle" aria-pressed="false" onclick="togglePw('gtm-pin', this)">Show</button>
              </div>
              <div class="hint">Set <span class="mono">GTM_ADMIN_KEY</span> in Render Environment Variables to customize your team passcode.</div>
            </div>
            <div id="gtm-err" class="form-alert" role="alert">${gtmState.error ? `${ic('alert', 16)}<span>${esc(gtmState.error)}</span>` : ''}</div>
            <button type="submit" class="btn auth-submit">${ic('lock', 15)}<span>Unlock GTM Dashboard</span></button>
          </form>
        </div>
      </div>`;
  }

  if (gtmState.loading && !gtmState.data) {
    return `<div class="page-head"><h1>CampusTix GTM Sign-ups</h1><p class="mut">Loading live acquisition stats…</p></div>`;
  }

  const d = gtmState.data || { goal: 50, total: 0, pct: 0, participants: 0, organizers: 0, topChannel: 'None yet', topChannelCount: 0, byRole: [], byChannel: [], rows: [], storage: 'local' };
  const isSupa = d.storage === 'supabase';
  const filtered = (d.rows || []).filter(r => {
    if (gtmState.role !== 'all' && r.role !== gtmState.role) return false;
    if (gtmState.channel !== 'all' && r.channel !== gtmState.channel) return false;
    if (gtmState.q.trim()) {
      const needle = gtmState.q.trim().toLowerCase();
      const hay = `${r.name_masked} ${r.email_masked} ${r.matric_masked} ${r.org} ${r.channel} ${r.utm_source}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  const activeChannels = (d.byChannel || []).filter(c => c.count > 0).length;
  const maxRole = Math.max(1, ...(d.byRole || []).map(x => x.count));
  const maxCh = Math.max(1, ...(d.byChannel || []).map(x => x.count));

  return `
    <div class="gtm-wrap">
      <div class="gtm-head">
        <div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <h1>CampusTix GTM Sign-ups</h1>
            <span class="pill ${isSupa ? 'ok' : 'warn'}">${isSupa ? '● Supabase Live' : 'Local Dev Fallback'}</span>
          </div>
          <p class="mut" style="margin:6px 0 0">Live sign-ups by role and acquisition channel. Exported CSV files automatically mask student emails, matric numbers, and phone numbers.</p>
        </div>
        <div class="gtm-actions">
          <button type="button" class="btn ghost sm" onclick="gtmState.showLinks=!gtmState.showLinks;render()">${ic('copy', 14)}<span>Tracked links</span></button>
          <button type="button" class="btn ghost sm" onclick="loadGtmAdmin(true)">${ic('refresh', 14)}<span>Refresh</span></button>
          <a class="btn sm" href="${API}?action=gtm_export_csv">${ic('download', 14)}<span>Export Masked CSV</span></a>
          <button type="button" class="btn ghost sm" onclick="lockGtmAdmin()" title="Lock dashboard">${ic('lock', 14)}<span>Lock</span></button>
        </div>
      </div>

      ${d.storageError ? `<div class="auth-notice" role="alert">${ic('alert', 16)}<span>Supabase fetch error: ${esc(d.storageError)}</span></div>` : ''}

      ${gtmState.showLinks ? `
        <div class="gtm-panel gtm-links-box">
          <div class="gtm-panel-head">
            <strong>Tracked Campaign Links (auto-fills referral channel on signup)</strong>
            <span class="mut" style="font-size:12px">Click any button to copy</span>
          </div>
          <div class="gtm-link-chips">
            ${[
              ['tiktok', 'TikTok Bio (@campustix)'],
              ['ig', 'Instagram Bio (@campus_tix)'],
              ['whatsapp', 'WhatsApp Groups / Status'],
              ['wechat', 'WeChat Club Outreach'],
              ['walkup', 'Campus Walk-Up QR'],
              ['referral', 'Friend / Club Referral']
            ].map(([slug, lbl]) => `<button type="button" class="btn ghost sm" onclick="copyTrackedLink('${slug}','${lbl}')">${ic('copy', 13)}<span>${lbl}</span></button>`).join('')}
          </div>
        </div>` : ''}

      <div class="gtm-kpi-grid">
        <div class="gtm-kpi">
          <div class="gtm-kpi-lbl">Total Sign-ups</div>
          <div class="gtm-kpi-val">${d.total} <span class="gtm-kpi-sub">/ ${d.goal}</span></div>
          <div class="gtm-kpi-foot">${d.pct}% of First-${d.goal} goal</div>
        </div>
        <div class="gtm-kpi">
          <div class="gtm-kpi-lbl">UMS Students</div>
          <div class="gtm-kpi-val">${d.participants}</div>
          <div class="gtm-kpi-foot">Participant accounts</div>
        </div>
        <div class="gtm-kpi">
          <div class="gtm-kpi-lbl">Club Organizers</div>
          <div class="gtm-kpi-val">${d.organizers}</div>
          <div class="gtm-kpi-foot">Organizer / Urusetia interest</div>
        </div>
        <div class="gtm-kpi">
          <div class="gtm-kpi-lbl">Top Channel</div>
          <div class="gtm-kpi-val gtm-kpi-ch">${esc(d.topChannel)}</div>
          <div class="gtm-kpi-foot">${d.topChannelCount} sign-up${d.topChannelCount === 1 ? '' : 's'}</div>
        </div>
      </div>

      <div class="gtm-split">
        <div class="gtm-panel">
          <div class="gtm-panel-head">
            <strong>Breakdown by Role</strong>
            <span class="pill">${ic('users', 12)} ${d.total} total</span>
          </div>
          <div class="gtm-bars">
            ${(d.byRole || []).map(item => `
              <div class="gtm-bar-row">
                <div class="gtm-bar-top">
                  <span>${esc(item.label)}</span>
                  <strong>${item.count} (${item.pct}%)</strong>
                </div>
                <div class="gtm-track"><div class="gtm-fill dark" style="width:${item.count ? Math.max(4, Math.round((item.count / maxRole) * 100)) : 0}%"></div></div>
              </div>`).join('')}
          </div>
        </div>

        <div class="gtm-panel">
          <div class="gtm-panel-head">
            <strong>Breakdown by Referral Channel</strong>
            <span class="mut" style="font-size:12px">${activeChannels} active channel${activeChannels === 1 ? '' : 's'}</span>
          </div>
          <div class="gtm-bars">
            ${(d.byChannel || []).map(item => `
              <div class="gtm-bar-row">
                <div class="gtm-bar-top">
                  <span>${esc(item.channel)}</span>
                  <strong>${item.count} (${item.pct}%)</strong>
                </div>
                <div class="gtm-track"><div class="gtm-fill brand" style="width:${item.count ? Math.max(4, Math.round((item.count / maxCh) * 100)) : 0}%"></div></div>
              </div>`).join('')}
          </div>
        </div>
      </div>

      <div class="gtm-panel">
        <div class="gtm-table-tools">
          <div class="field" style="margin:0;flex:1;min-width:200px">
            <label for="gtm-q">Search</label>
            <input id="gtm-q" type="search" value="${esc(gtmState.q)}" placeholder="Search masked name, matric, club, channel…" oninput="setGtmFilter('q', this.value)">
          </div>
          <div class="field" style="margin:0;min-width:160px">
            <label for="gtm-role">Role</label>
            <select id="gtm-role" onchange="setGtmFilter('role', this.value)">
              <option value="all" ${gtmState.role === 'all' ? 'selected' : ''}>All roles</option>
              <option value="participant" ${gtmState.role === 'participant' ? 'selected' : ''}>UMS Student</option>
              <option value="organizer" ${gtmState.role === 'organizer' ? 'selected' : ''}>Club Organizer</option>
            </select>
          </div>
          <div class="field" style="margin:0;min-width:170px">
            <label for="gtm-ch">Channel</label>
            <select id="gtm-ch" onchange="setGtmFilter('channel', this.value)">
              <option value="all" ${gtmState.channel === 'all' ? 'selected' : ''}>All channels</option>
              ${GTM_CHANNELS.map(ch => `<option value="${ch}" ${gtmState.channel === ch ? 'selected' : ''}>${ch}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="table-wrap" style="margin-top:14px">
          <table class="tbl">
            <thead>
              <tr>
                <th>Time (MYT)</th>
                <th>Role</th>
                <th>User (Masked)</th>
                <th>Matric / Club</th>
                <th>Phone (Masked)</th>
                <th>Channel</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map(r => `
                <tr>
                  <td class="mono">${esc(r.time_myt)}</td>
                  <td><span class="pill ${r.role === 'organizer' ? 'brand' : 'ok'}">${r.role === 'organizer' ? 'Organizer' : 'Student'}</span></td>
                  <td><strong>${esc(r.name_masked)}</strong><div class="mut" style="font-size:12px">${esc(r.email_masked)}</div></td>
                  <td class="mono">${esc(r.role === 'organizer' ? (r.org || 'Club') : (r.matric_masked || '—'))}</td>
                  <td class="mono">${esc(r.phone_masked || '—')}</td>
                  <td><span class="pill">${esc(r.channel)}</span></td>
                </tr>`).join('')
                : `<tr><td colspan="6" class="mut" style="text-align:center;padding:28px">No sign-ups match your filter yet. Share your tracked links to start filling your First-50 tracker!</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </div>`;
}

init();
