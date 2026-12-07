/* TC Kreidelinie · Club-App (Demo). Buchungen liegen in localStorage['tk-bookings'] – dieselbe Herkunft wie die Webseite
   (engelstraenen.github.io), darum erscheinen Webseiten-Buchungen sofort hier. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const KEY = 'tk-bookings', SEEN = 'tk-seen';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
const save = L => { localStorage.setItem(KEY, JSON.stringify(L)); };
const eur = v => v.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const desk = () => innerWidth >= 960;
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], WDL = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const today = new Date(); today.setHours(0, 0, 0, 0);
const dayDate = d => { const x = new Date(today); x.setDate(today.getDate() + d); return x; };
const iso = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
const offOf = s => Math.round((new Date(s + 'T00:00:00') - today) / 864e5);
const dLabel = s => { const o = offOf(s), x = new Date(s + 'T00:00:00'); return o === 0 ? 'Heute' : o === 1 ? 'Morgen' : `${WD[x.getDay()]} ${x.getDate()}.${x.getMonth() + 1}.`; };

/* Belegung wie auf der Webseite (gleiche Formel → gleiche freie Plätze) */
const rnd = s => { const x = Math.sin(s) * 10000; return x - Math.floor(x); };
const busy = (d, h, c) => { const dow = (today.getDay() + d) % 7, we = dow === 0 || dow === 6; const p = 0.15 + (h >= 17 && h <= 20 ? .45 : 0) + (we && h >= 9 && h <= 13 ? .45 : 0) + (h <= 8 ? -.1 : 0); return rnd(d * 97 + h * 13 + c * 7) < p; };
const mine = (d, h, c) => load().some(b => b.type === 'platz' && b.date === iso(dayDate(d)) && +b.hour === h && +b.court === c);

let toastT; const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('is-on'), 2600); };

/* ---------- Personen ---------- */
const PEOPLE = {
  Anna: { a: 28, lk: 15.2, img: 'img/p-anna.webp', l: ['Spielt am liebsten abends', 'Doppel', 'Kommt aus der Umgebung'] },
  Deniz: { a: 23, lk: 9.6, img: 'img/p-deniz.webp', l: ['Will Matchpraxis fürs Medenspiel', 'Einzel', 'Morgens vor der Uni'] },
  Sophie: { a: 35, lk: 19.4, img: 'img/p-sophie.webp', l: ['Wiedereinsteigerin nach 8 Jahren', 'Doppel & Mixed', 'Nach Feierabend'] },
  Tobias: { a: 52, lk: 13.1, img: 'img/p-tobias.webp', l: ['Sucht feste Einzelrunde', 'Einzel', 'Samstags vormittags'] },
  Lena: { a: 41, lk: 14.8, img: 'img/p-lena.webp' },
  Markus: { a: 34, lk: 16.1, img: 'img/p-markus.webp' }
};
const lkTxt = v => 'LK ' + String(v).replace('.', ',');
const avatar = (n, cls = '') => PEOPLE[n] ? `<img class="${cls}" src="${PEOPLE[n].img}" alt="" width="46" height="46" loading="lazy" onerror="this.outerHTML='<span class=&quot;av ${cls}&quot;>${n[0]}</span>'">` : `<span class="av ${cls}">${n[0]}</span>`;

/* ---------- Navigation ---------- */
const VIEWS = ['home', 'buchen', 'spielen', 'club', 'mehr'];
function go(v, push = true) {
  if (!VIEWS.includes(v)) v = 'home';
  VIEWS.forEach(x => { $('#' + x).hidden = x !== v; });
  $$('.tabs a').forEach(a => a.setAttribute('aria-current', a.dataset.go === v ? 'page' : 'false'));
  if (push && location.hash !== '#' + v) history.replaceState(null, '', '#' + v);
  if (v !== 'home') closeSheet(true);
  if (v === 'buchen') { localStorage.setItem(SEEN, Date.now()); renderLists(); }
  scrollTo({ top: 0, behavior: 'auto' });
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-go]'); if (!a) return;
  e.preventDefault(); go(a.dataset.go);
  if (a.dataset.guest) { setWho('gast'); toast('Freien Platz auf der Karte antippen'); }
  if (a.dataset.focus) setTimeout(() => $('#' + a.dataset.focus)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }), 60);
});
addEventListener('hashchange', () => go(location.hash.slice(1), false));

/* ================= HOME: Platzkarte ================= */
/* Plätze im Luftbild in % (links, oben, Breite, Höhe) – gemessen am Foto img/plaetze */
const COURTS = window.TK_COURTS || [[1, 11.7, 13.3, 24.4, 34.3], [2, 37.5, 13.3, 24.4, 34.3], [3, 63.3, 13.3, 24.4, 34.3], [4, 11.7, 49.5, 24.4, 33.5], [5, 37.5, 49.5, 24.4, 33.5], [6, 63.3, 49.5, 24.4, 33.5]];
const st = { d: 0, h: Math.min(21, Math.max(7, new Date().getHours() + 1)), c: null, who: 'mitglied', mates: ['Lena', 'Markus'], rent: { 'Leihschläger': 0, 'Dose Bälle': 0, 'Ballmaschine': 0 } };
if (new Date().getHours() >= 21) { st.d = 1; st.h = 18; }
const RENT = [['Leihschläger', 3, 4, 'img/rk-allround-800.webp', 'Allround, 285 g'], ['Dose Bälle', 5, 3, 'img/rk-baelle-800.webp', '4 Bälle, neu'], ['Ballmaschine', 8, 1, 'img/rk-maschine-800.webp', 'pro Stunde, 150 Bälle']];

const days = $('#days');
for (let d = 0; d < 7; d++) { const x = dayDate(d), b = document.createElement('button'); b.type = 'button'; b.dataset.d = d; b.innerHTML = `${d === 0 ? 'Heute' : WD[x.getDay()]}<small>${x.getDate()}.${x.getMonth() + 1}.</small>`; days.appendChild(b); }
days.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.d = +b.dataset.d; renderMap(); if (st.c) renderSheet(); });
$('#todayTxt').textContent = `${WDL[today.getDay()]}, ${today.getDate()}.${today.getMonth() + 1}. · 6 Plätze, Allwetter, Flutlicht`;
const hr = $('#hour'), ticks = $('#ticks');
for (let h = 7; h <= 22; h += (h < 21 ? 2 : 1)) { const s = document.createElement('span'); s.textContent = h; s.dataset.h = h; ticks.appendChild(s); }
hr.addEventListener('input', () => { st.h = +hr.value; renderMap(); if (st.c) renderSheet(); });

const courtsEl = $('#courts');
COURTS.forEach(([n, l, t, w, h]) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'court'; b.dataset.c = n;
  b.style.cssText = `left:${l}%;top:${t}%;width:${w}%;height:${h}%`;
  b.innerHTML = `${n}<small></small>`;
  b.addEventListener('click', () => {
    if (mine(st.d, st.h, n)) { toast(`Platz ${n} um ${st.h}:00 ist schon deiner`); return; }
    if (busy(st.d, st.h, n)) { const alt = COURTS.map(c => c[0]).find(c => !busy(st.d, st.h, c) && !mine(st.d, st.h, c)); toast(alt ? `Platz ${n} ist belegt – Platz ${alt} ist frei` : `Um ${st.h}:00 ist alles belegt`); return; }
    openSheet(n);
  });
  courtsEl.appendChild(b);
});

function renderMap() {
  hr.value = st.h; hr.style.setProperty('--p', ((st.h - 7) / 14 * 100) + '%');
  $('#hourTxt').textContent = `${st.h}:00`;
  $$('button', days).forEach(b => b.setAttribute('aria-pressed', +b.dataset.d === st.d));
  $$('span', ticks).forEach(s => s.classList.toggle('on', +s.dataset.h === st.h));
  let free = 0;
  $$('.court', courtsEl).forEach(b => {
    const c = +b.dataset.c, m = mine(st.d, st.h, c), bz = !m && busy(st.d, st.h, c);
    if (!m && !bz) free++;
    b.classList.toggle('busy', bz); b.classList.toggle('mine', m); b.classList.toggle('sel', st.c === c);
    $('small', b).textContent = m ? 'deins' : bz ? 'belegt' : 'frei';
    b.setAttribute('aria-label', `Platz ${c}, ${st.h} Uhr, ${m ? 'von dir gebucht' : bz ? 'belegt' : 'frei'}`);
  });
  $('#freeTxt').textContent = `${free} von 6 frei`;
}

/* ---------- Buchungs-Sheet ---------- */
const sheet = $('#sheet'), scrim = document.createElement('div'); scrim.className = 'scrim'; document.body.appendChild(scrim);
scrim.addEventListener('click', () => closeSheet());
function openSheet(c) {
  st.c = c; $('#done').hidden = true; $('.sheet__in', sheet).hidden = false; $('.sheet__img', sheet).hidden = false;
  sheet.hidden = false; renderSheet(); renderMap(); renderNext();
  requestAnimationFrame(() => { sheet.classList.add('is-on'); if (!desk()) scrim.classList.add('is-on'); });
  sheet.scrollTop = 0;
  if (desk()) sheet.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
  setTimeout(() => $('#sClose').focus({ preventScroll: true }), 350);
}
function closeSheet(quiet) {
  if (sheet.hidden) return;
  sheet.classList.remove('is-on'); scrim.classList.remove('is-on'); const c = st.c; st.c = null; renderMap(); renderNext();
  setTimeout(() => { if (!st.c) sheet.hidden = true; }, desk() || quiet ? 0 : 450);
  if (!quiet && c) $(`.court[data-c="${c}"]`)?.focus({ preventScroll: true });
}
$('#sClose').addEventListener('click', () => closeSheet());
addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); closeNote(); closeGate(); } });
/* nach unten wischen schließt das Sheet (Handy) */
let sy = null; sheet.addEventListener('touchstart', e => { sy = sheet.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
sheet.addEventListener('touchmove', e => { if (sy === null || desk()) return; const dy = e.touches[0].clientY - sy; if (dy > 0) sheet.style.transform = `translateY(${dy}px)`; }, { passive: true });
sheet.addEventListener('touchend', e => { if (sy === null || desk()) return; const dy = e.changedTouches[0].clientY - sy; sheet.style.transform = ''; sy = null; if (dy > 110) closeSheet(); });

function setWho(w) { st.who = w; $$('[data-who]').forEach(b => b.setAttribute('aria-pressed', b.dataset.who === w)); if (st.c) renderSheet(); }
$$('[data-who]').forEach(b => b.addEventListener('click', () => setWho(b.dataset.who)));

const slots = $('#slots');
for (let h = 7; h <= 21; h++) { const b = document.createElement('button'); b.type = 'button'; b.dataset.h = h; b.textContent = `${String(h).padStart(2, '0')}:00`; slots.appendChild(b); }
slots.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; st.h = +b.dataset.h; renderMap(); renderSheet(); });

const rentRows = $('#rentRows');
RENT.forEach(([n, p, mx, img, sub]) => {
  const r = document.createElement('div'); r.className = 'rrow'; r.dataset.r = n;
  r.innerHTML = `<img src="${img}" alt="" width="52" height="52" loading="lazy"><span><b>${n}</b><span>${sub} · ${eur(p)}</span></span><span class="step"><button type="button" aria-label="${n} weniger">–</button><output>0</output><button type="button" aria-label="${n} mehr">+</button></span>`;
  const [mi, pl] = $$('button', r);
  mi.addEventListener('click', () => { st.rent[n] = Math.max(0, st.rent[n] - 1); renderSheet(); syncRentCards(); });
  pl.addEventListener('click', () => { st.rent[n] = Math.min(mx, st.rent[n] + 1); renderSheet(); syncRentCards(); });
  rentRows.appendChild(r);
});
const rentSum = () => RENT.reduce((a, [n, p]) => a + st.rent[n] * p, 0);
const guestFee = () => st.mates.filter(m => !PEOPLE[m]).length * 10;
const total = () => (st.who === 'gast' ? 20 : 0) + rentSum() + guestFee();

function renderSheet() {
  const c = st.c; if (!c) return;
  $('#sTitle').textContent = `Platz ${c}`;
  $('#sMeta').textContent = `Allwetterbelag | Flutlicht${c <= 3 ? ' | Blick zur Terrasse' : ''}`;
  $$('button', slots).forEach(b => { const h = +b.dataset.h, m = mine(st.d, h, c), bz = busy(st.d, h, c) || m; b.disabled = bz; b.setAttribute('aria-pressed', h === st.h && !bz); b.setAttribute('aria-label', `${h} Uhr${m ? ', schon deins' : bz ? ', belegt' : ''}`); });
  const mates = $('#mates');
  mates.innerHTML = st.mates.map(m => `<li>${avatar(m)}<span><b>${m}</b><span>${PEOPLE[m] ? lkTxt(PEOPLE[m].lk) : 'Gast · 10 €'}</span></span><button type="button" class="rm" data-rm="${m}" aria-label="${m} entfernen"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></li>`).join('') || '<li class="muted">Noch niemand – du kannst auch allein buchen (Ballmaschine).</li>';
  $$('.rrow', rentRows).forEach(r => { $('output', r).textContent = st.rent[r.dataset.r]; });
  const rs = RENT.filter(([n]) => st.rent[n]).map(([n]) => `${st.rent[n]}× ${n}`);
  $('#rentSum').textContent = rs.length ? '– ' + rs.join(', ') : '– nichts';
  $('#sSum').textContent = eur(total());
  const free = !busy(st.d, st.h, c) && !mine(st.d, st.h, c);
  $('#sBook').disabled = !free; $('#sBook').textContent = free ? `Platz buchen · ${st.h}:00` : 'Uhrzeit wählen';
}
$('#mates').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; st.mates = st.mates.filter(m => m !== b.dataset.rm); renderSheet(); renderPick(); });
const pick = $('#pick');
function renderPick() {
  const pool = [...new Set(['Lena', 'Markus', ...accepted])].filter(n => !st.mates.includes(n));
  pick.innerHTML = pool.map(n => `<button type="button" data-add="${n}">${avatar(n)}${n}</button>`).join('') + '<input type="text" id="gName" placeholder="Gast: Vorname" aria-label="Gast mit Vornamen hinzufügen" enterkeyhint="done" maxlength="20"><button type="button" data-addg="1">+ Gast</button>';
}
$('#addMate').addEventListener('click', () => { if (st.mates.length >= 3) { toast('Mehr als 4 Spieler passen nicht auf einen Platz'); return; } pick.hidden = !pick.hidden; renderPick(); });
pick.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  let n = b.dataset.add;
  if (b.dataset.addg) { n = $('#gName').value.trim(); if (!n) { $('#gName').focus(); return; } n = n[0].toUpperCase() + n.slice(1); }
  if (st.mates.length >= 3) { toast('Mehr als 4 Spieler passen nicht auf einen Platz'); return; }
  st.mates.push(n); pick.hidden = true; renderSheet();
});
pick.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'gName') { e.preventDefault(); $('[data-addg]', pick).click(); } });

$('#sBook').addEventListener('click', () => {
  const c = st.c; if (!c || busy(st.d, st.h, c) || mine(st.d, st.h, c)) return;
  const code = String(1000 + Math.floor(Math.random() * 9000)).split('').join(' ');
  const b = { id: 'a' + Date.now(), type: 'platz', date: iso(dayDate(st.d)), hour: st.h, court: c, who: st.who, mates: st.mates.slice(), rent: RENT.filter(([n]) => st.rent[n]).map(([n]) => `${st.rent[n]}× ${n}`), sum: total(), code, src: 'app', ts: Date.now() };
  const L = load(); L.push(b); save(L); localStorage.setItem(SEEN, Date.now());
  $('#doneTitle').textContent = `Platz ${c} ist deins.`;
  $('#doneTxt').textContent = `${dLabel(b.date)}, ${st.h}:00–${st.h + 1}:00 Uhr${b.mates.length ? ' mit ' + b.mates.join(', ') : ''}${b.rent.length ? ' · Verleih liegt am Tresen bereit' : ''}${b.sum ? ' · ' + eur(b.sum) + ' am Tor' : ''}. (Demo)`;
  $('#doneCode').textContent = code;
  $('.sheet__in', sheet).hidden = true; $('.sheet__img', sheet).hidden = true; $('#done').hidden = false; sheet.scrollTop = 0;
  if (navigator.vibrate) navigator.vibrate(30);
  Object.keys(st.rent).forEach(k => st.rent[k] = 0); syncRentCards();
  renderMap(); renderNext(); renderLists();
});
$('#doneOk').addEventListener('click', () => closeSheet());
$('#doneTable').addEventListener('click', () => { const h = Math.min(21, st.h + 1); closeSheet(true); go('club'); tState.time = `${h}:00`; tState.sel = [1, 2, 3, 4].find(n => !busyT(n)) || null; renderT(); setTimeout(() => $('#tisch').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }), 60); toast(tState.sel ? `Tisch ${tState.sel} um ${h}:00 vorgemerkt` : 'Tisch wählen'); });

/* ---------- Nächste Termine ---------- */
const upcoming = () => load().filter(b => offOf(b.date) >= 0).sort((a, b) => (a.date + String(a.hour ?? a.time).padStart(5, '0')).localeCompare(b.date + String(b.hour ?? b.time).padStart(5, '0')));
const bRow = (b, del) => {
  const t = b.type === 'platz';
  const what = t ? `Platz ${b.court} · ${b.hour}:00 Uhr` : `Tisch ${b.table} · ${b.time} Uhr`;
  const sub = t ? `${dLabel(b.date)}${b.mates?.length ? ' · mit ' + b.mates.join(', ') : ''}${b.rent?.length ? ' · ' + b.rent.join(', ') : ''}` : `${dLabel(b.date)} · ${b.pers} Personen${b.order?.length ? ' · ' + b.order.length + ' Positionen vorbestellt' : ''}`;
  return `<div class="nb"><span class="nb__ic">${t ? b.court : 'T' + b.table}</span><span><b>${what}</b><span>${sub}</span></span>${b.src === 'web' ? '<span class="tag">Webseite</span>' : ''}${del ? `<button type="button" class="del" data-del="${b.id}" aria-label="${what} stornieren"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>` : ''}</div>`;
};
function renderNext() {
  const U = upcoming().slice(0, 3), box = $('#nextBox');
  box.innerHTML = (st.c && !desk() ? '' : (U.length ? '<h3 style="margin:4px 0 0">Als Nächstes</h3>' + U.map(b => bRow(b)).join('') : '')) + (st.c ? '' : '<p class="hint">Grün ist frei – tipp einen Platz an, um ihn zu buchen. Uhrzeit unten mit dem Regler.</p>');
}
function renderLists() {
  const U = upcoming();
  $('#bookList').innerHTML = U.length ? U.map(b => bRow(b, true)).join('') : '<div class="empty">Noch nichts gebucht. Auf der Karte einen grünen Platz antippen – oder auf der Webseite buchen, es erscheint dann hier.</div>';
  const seen = +localStorage.getItem(SEEN) || 0;
  $('#bDot').hidden = !load().some(b => b.src === 'web' && b.ts > seen);
}
$('#bookList').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (!b) return; save(load().filter(x => x.id !== b.dataset.del)); toast('Storniert (Demo)'); renderLists(); renderMap(); renderNext(); });
addEventListener('storage', e => { if (e.key === KEY) { renderMap(); renderNext(); renderLists(); const L = load(), n = L[L.length - 1]; if (n && n.src === 'web') toast(`Von der Webseite: ${n.type === 'platz' ? 'Platz ' + n.court + ', ' + n.hour + ':00' : 'Tisch ' + n.table}`); } });

/* ================= SPIELEN ================= */
$$('[data-sub]').forEach(b => b.addEventListener('click', () => { $$('[data-sub]').forEach(x => x.setAttribute('aria-selected', x === b)); ['partner', 'spieltag', 'plan'].forEach(id => $('#' + id).hidden = id !== b.dataset.sub); }));

/* Partnersuche */
const accepted = [];
let deck = ['Anna', 'Deniz', 'Sophie', 'Tobias'], hist = [];
const stack = $('#pfStack');
const ICO = ['<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M5 9c4 1 7 4 7 11M19 15c-4-1-7-4-7-11"/></svg>', '<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M3 19c0-3 2.5-5 5-5s5 2 5 5M11 19c0-3 2.5-5 5-5s5 2 5 5"/></svg>', '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>'];
function renderDeck() {
  stack.innerHTML = '';
  if (!deck.length) { stack.innerHTML = '<div class="pf__end"><b style="font-size:20px;color:var(--ink)">Alle gesehen.</b><span>Neue Spieler kommen jede Woche dazu.</span><button type="button" class="btn btn--ghost" id="pfAgain">Nochmal ansehen</button></div>'; $('#pfAgain').addEventListener('click', () => { deck = ['Anna', 'Deniz', 'Sophie', 'Tobias'].filter(n => !accepted.includes(n)); if (!deck.length) deck = ['Anna', 'Deniz', 'Sophie', 'Tobias']; renderDeck(); }); return; }
  deck.slice(0, 2).reverse().forEach(n => {
    const p = PEOPLE[n], el = document.createElement('article'); el.className = 'pcard'; el.dataset.n = n;
    const dots = Array.from({ length: 6 }, (_, i) => `<i class="${i < Math.round((25 - p.lk) / 4) ? 'on' : ''}"></i>`).join('');
    el.innerHTML = `<div class="pcard__img"><img src="${p.img}" alt="Porträt von ${n}" width="768" height="1024" draggable="false"><button type="button" class="pcard__nav l" aria-label="Vorherige Person"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="pcard__nav r" aria-label="Nächste Person"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button><span class="stamp yes">Spielen</span><span class="stamp no">Später</span></div><div class="pcard__in"><h3>${n}, ${p.a}</h3><div class="lk">${lkTxt(p.lk)} ${dots}</div><ul>${p.l.map((t, i) => `<li>${ICO[i]}${t}</li>`).join('')}</ul></div>`;
    stack.appendChild(el);
  });
  const top = stack.lastElementChild; drag(top);
  $('.pcard__nav.r', top).addEventListener('click', () => decide(false, true));
  $('.pcard__nav.l', top).addEventListener('click', () => { if (!hist.length) { toast('Das ist die erste Karte'); return; } deck.unshift(hist.pop()); renderDeck(); });
}
function decide(yes, skip) {
  const top = stack.lastElementChild; if (!top || !top.dataset.n) return;
  const n = top.dataset.n;
  top.style.transform = `translateX(${yes ? 130 : -130}%) rotate(${yes ? 14 : -14}deg)`; top.style.opacity = '0';
  $('.stamp.' + (yes ? 'yes' : 'no'), top).style.opacity = 1;
  hist.push(deck.shift());
  setTimeout(renderDeck, reduce ? 0 : 380);
  if (yes) { accepted.push(n); addMatch(n); toast(`Anfrage an ${n} gesendet`); }
  else if (!skip) toast(`${n} später`);
}
function drag(el) {
  let x0 = null, dx = 0;
  el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; x0 = e.clientX; dx = 0; el.setPointerCapture(e.pointerId); el.style.transition = 'none'; });
  el.addEventListener('pointermove', e => { if (x0 === null) return; dx = e.clientX - x0; el.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; $('.stamp.yes', el).style.opacity = Math.max(0, dx / 110); $('.stamp.no', el).style.opacity = Math.max(0, -dx / 110); });
  const end = () => { if (x0 === null) return; x0 = null; el.style.transition = ''; if (Math.abs(dx) > 100) decide(dx > 0); else { el.style.transform = ''; $$('.stamp', el).forEach(s => s.style.opacity = 0); } };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
$('#pfYes').addEventListener('click', () => decide(true));
$('#pfNo').addEventListener('click', () => decide(false));
addEventListener('keydown', e => { if ($('#partner').hidden || $('#spielen').hidden || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return; if (e.key === 'ArrowRight') decide(true); if (e.key === 'ArrowLeft') decide(false); });
const matchList = $('#matchList');
function addMatch(n) {
  const el = document.createElement('div'); el.className = 'nb';
  el.innerHTML = `${avatar(n)}<span><b>${n}</b><span>Anfrage gesendet …</span></span>`;
  matchList.prepend(el);
  setTimeout(() => {
    let d = 1, h = 18, c = null;
    for (let dd = 1; dd < 7 && !c; dd++) for (const hh of [18, 19, 17, 20]) { const f = COURTS.map(x => x[0]).find(cc => !busy(dd, hh, cc) && !mine(dd, hh, cc)); if (f) { d = dd; h = hh; c = f; break; } }
    $('span span', el).textContent = `Hat zugesagt! ${dLabel(iso(dayDate(d)))} ${h}:00 ist Platz ${c} frei.`;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tag'; b.style.cssText = 'min-height:44px;border:0;cursor:pointer'; b.textContent = 'Platz buchen';
    b.addEventListener('click', () => { st.d = d; st.h = h; st.mates = [n]; go('home'); renderMap(); openSheet(c); });
    el.appendChild(b); el.classList.add('flash');
  }, 2600);
}

/* Medenspiel live */
const MD = [
  ['Platz 1', 'Herren 30', [[6, 4], [3, 2]], 'J. Becker / T. Arnold', 'M. Wolf / S. Kühn'],
  ['Platz 2', 'Damen 40', [[2, 6], [4, 4]], 'K. Lange / A. Brandt', 'P. Simon / H. Roth'],
  ['Platz 3', 'Herren 50', [[6, 1], [6, 3]], 'R. Krämer', 'D. Hahn'],
  ['Platz 4', 'Damen 30', [[1, 6], [2, 5]], 'L. Vogt', 'E. Franke'],
  ['Platz 5', 'Herren 60', [[6, 4], [1, 0]], 'W. Schulte / G. Berg', 'U. Engel / F. Busch'],
  ['Platz 6', 'Damen 50', [[4, 6], [3, 3]], 'M. Peters', 'C. Haas']
];
const setDone = s => (s[0] >= 6 || s[1] >= 6) && Math.abs(s[0] - s[1]) >= 2 || s[0] === 7 || s[1] === 7;
const won = sets => { let a = 0, b = 0; sets.forEach(s => { if (setDone(s)) s[0] > s[1] ? a++ : b++; }); return a === 2 ? 1 : b === 2 ? -1 : 0; };
const mdRows = $('#mdRows');
function renderMD(flashI) {
  mdRows.innerHTML = MD.map(([pl, tm, sets, h, a], i) => {
    const w = won(sets), last = sets.length - 1;
    return `<li class="${w ? 'done' : ''}${i === flashI ? ' flash' : ''}" data-i="${i}"><button type="button" aria-expanded="false"><span class="pl">${pl}</span><span class="tm">${tm}</span><span class="ss3">${sets.map((x, k) => `<span class="s ${k === last && !w ? 'cur' : ''}">${x.join(':')}</span>`).join('')}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><div class="det">Kreidelinie: ${h}<br>Buchenhain: ${a}<br>${w ? (w > 0 ? 'Punkt für Kreidelinie ✓' : 'Punkt für Buchenhain') : 'läuft – ' + (sets[last][0] + sets[last][1]) + '. Spiel im ' + (last + 1) + '. Satz'}</div></li>`;
  }).join('');
  $('#mdHome').textContent = MD.filter(m => won(m[2]) > 0).length;
  $('#mdAway').textContent = MD.filter(m => won(m[2]) < 0).length;
}
mdRows.addEventListener('click', e => { const li = e.target.closest('li'); if (!li) return; li.classList.toggle('open'); $('button', li).setAttribute('aria-expanded', li.classList.contains('open')); });
function tick() {
  const open = MD.map((m, i) => i).filter(i => !won(MD[i][2])); if (!open.length) return;
  const i = open[Math.floor(Math.random() * open.length)], sets = MD[i][2], s = sets[sets.length - 1];
  s[Math.random() < .55 ? 0 : 1]++;
  if (setDone(s) && !won(sets)) { if (sets.length < 2) sets.push([0, 0]); else sets.push(Math.random() < .55 ? [10, 7] : [8, 10]); }
  const opened = $$('li.open', mdRows).map(l => +l.dataset.i);
  renderMD(i); opened.forEach(k => { const li = $(`li[data-i="${k}"]`, mdRows); li.classList.add('open'); $('button', li).setAttribute('aria-expanded', 'true'); });
}
renderMD(); setInterval(tick, 5200);

/* Spielplan */
const SEASON = [['Heute', '', 'Herren 30 bis Damen 50', 'TC Buchenhain', 'Heim', 'live'], ['Sa', '8.5.', 'Herren 30', 'TV Lindenhof', 'Auswärts', ''], ['So', '9.5.', 'Damen 40', 'TC Am Wasserturm', 'Heim', ''], ['Sa', '22.5.', 'Herren 50', 'SV Eichengrund', 'Heim', ''], ['So', '6.6.', 'Damen 30', 'TC Buchenhain', 'Auswärts', ''], ['Sa', '19.6.', 'Herren 60', 'TV Lindenhof', 'Heim', ''], ['So', '4.7.', 'Damen 50', 'TC Am Wasserturm', 'Auswärts', '']];
$('#seasonList').innerHTML = '<h2 style="margin-bottom:6px">Sommer-Medenrunde 2027</h2>' + SEASON.map(([d, dt, tm, opp, ha, live]) => `<div class="ss"><span class="ss__d">${d}<small>${dt}</small></span><span><b>${tm}</b><span>gegen ${opp}</span></span>${live ? '<span class="live">live</span>' : `<span class="ha">${ha}</span>`}</div>`).join('');

/* ================= CLUB: Tisch + Vorbestellung + Verleih ================= */
const TABLES = [[1, 1020, 373], [2, 790, 171], [3, 790, 375], [4, 790, 596], [5, 566, 166], [6, 566, 374], [7, 566, 596], [8, 353, 166], [9, 340, 375], [10, 338, 596]];
const tState = { sel: null, time: '19:00' };
const tSvg = $('#tSvg'), tTime = $('#tTime'), NS = 'http://www.w3.org/2000/svg';
for (let h = 15; h <= 21; h++) ['00', '30'].forEach(m => { if (h === 21 && m === '30') return; const o = document.createElement('option'); o.value = o.textContent = `${h}:${m}`; tTime.appendChild(o); });
const busyT = n => ((n * 7 + parseInt(tState.time, 10)) % 5) === 0;
TABLES.forEach(([n, x, y]) => {
  const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'tbl'); g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.dataset.n = n;
  g.innerHTML = `<circle cx="${x}" cy="${y}" r="62"/><text x="${x}" y="${y + 11}" text-anchor="middle">${n}</text>`;
  const p = () => { if (busyT(n) && tState.sel !== n) { toast(`Tisch ${n} ist um ${tState.time} schon reserviert`); return; } tState.sel = n; renderT(); };
  g.addEventListener('click', p); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); p(); } });
  tSvg.appendChild(g);
});
tTime.addEventListener('change', () => { tState.time = tTime.value; if (tState.sel && busyT(tState.sel)) tState.sel = null; renderT(); });
const DISHES = [['Match-Bowl', 13.9, 'img/bowl-800.webp', 'Quinoa, Hähnchen, Avocado, Kräuterdressing'], ['Flammkuchen', 11.5, 'img/flammkuchen-800.webp', 'Klassisch oder mit Ziegenkäse'], ['Zitronen-Tagliatelle', 14.5, 'img/pasta-800.webp', 'Zitrone, Parmesan, Rucola'], ['Clubschnitzel', 16.5, 'img/schnitzel-800.webp', 'Mit Bratkartoffeln und Salat']];
const DRINKS = [['Apfelschorle', 3.9], ['Alkoholfreies Weizen', 4.5], ['Eistee', 4.2], ['Cappuccino', 3.2]];
const order = {};
$('#dishes').innerHTML = DISHES.map(([n, p, img, t]) => `<li data-dish="${n}"><img src="${img}" alt="${n}" width="76" height="60" loading="lazy"><span><b>${n}</b><span>${t} · ${eur(p)}</span></span><span class="step"><button type="button" aria-label="${n} weniger">–</button><output>0</output><button type="button" aria-label="${n} mehr">+</button></span></li>`).join('');
DISHES.forEach(([n, p]) => order[n] = { n: 0, p });
$$('#dishes li').forEach(li => { const k = li.dataset.dish, [mi, pl] = $$('button', li); mi.addEventListener('click', () => { order[k].n = Math.max(0, order[k].n - 1); renderT(); }); pl.addEventListener('click', () => { order[k].n = Math.min(9, order[k].n + 1); renderT(); }); });
$('#drinks').innerHTML = DRINKS.map(([n, p]) => `<button type="button" data-drink="${n}" aria-pressed="false">${n} · ${eur(p)}</button>`).join('');
DRINKS.forEach(([n, p]) => order[n] = { n: 0, p, drink: 1 });
$$('#drinks button').forEach(b => b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); order[b.dataset.drink].n = on ? +$('#tPers').value : 0; renderT(); }));
$('#tPers').addEventListener('change', () => { $$('#drinks button[aria-pressed=true]').forEach(b => { order[b.dataset.drink].n = +$('#tPers').value; }); renderT(); });
function renderT() {
  tTime.value = tState.time;
  $$('.tbl', tSvg).forEach(g => { const n = +g.dataset.n, b = busyT(n) && n !== tState.sel; g.classList.toggle('busy', b); g.classList.toggle('sel', n === tState.sel); g.setAttribute('aria-label', `Tisch ${n}${n <= 4 ? ', Blick auf Platz 1' : ''}, ${b ? 'reserviert' : 'frei'}`); g.setAttribute('aria-pressed', n === tState.sel); });
  $('#tSel').textContent = tState.sel ? `Tisch ${tState.sel}${tState.sel <= 4 ? ' · Blick auf Platz 1' : ''}` : 'Tisch antippen';
  $$('#dishes li').forEach(li => { $('output', li).textContent = order[li.dataset.dish].n; });
  const items = Object.entries(order).filter(([, v]) => v.n);
  const sum = items.reduce((a, [, v]) => a + v.n * v.p, 0);
  $('#oSum').textContent = items.length ? items.map(([k, v]) => `${v.n}× ${k}`).join(' · ') + ' = ' + eur(sum) : 'Noch nichts gewählt';
}
$('#tSend').addEventListener('click', () => {
  if (!tState.sel) { toast('Bitte zuerst einen Tisch im Plan antippen'); $('#tisch').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); return; }
  const items = Object.entries(order).filter(([, v]) => v.n);
  const b = { id: 't' + Date.now(), type: 'tisch', date: iso(today), time: tState.time, table: tState.sel, pers: +$('#tPers').value, order: items.map(([k, v]) => [k, v.n, v.p]), sum: items.reduce((a, [, v]) => a + v.n * v.p, 0), src: 'app', ts: Date.now() };
  const L = load(); L.push(b); save(L); renderLists(); renderNext();
  toast(`Tisch ${b.table} um ${b.time} reserviert${items.length ? ' · Küche hat die Bestellung' : ''}`);
  const dish = DISHES.find(([n]) => order[n].n) || DISHES[0];
  setTimeout(() => showNote(b.table, b.time, dish), 3200);
});

/* Nachricht „Tisch ist bereit“ */
const note = $('#note');
function showNote(t, time, dish) {
  $('#nTitle').textContent = `Tisch ${t}`; $('#nBig').textContent = `ist um ${time} Uhr für euch bereit!`;
  const img = $('img', note); img.src = dish[2]; img.alt = dish[0];
  note.hidden = false; requestAnimationFrame(() => note.classList.add('is-on')); if (navigator.vibrate) navigator.vibrate([40, 60, 40]);
  setTimeout(() => $('#nOk').focus(), 300);
}
function closeNote() { if (note.hidden) return; note.classList.remove('is-on'); setTimeout(() => note.hidden = true, 350); }
$('#nOk').addEventListener('click', closeNote);
note.addEventListener('click', e => { if (e.target === note) closeNote(); });

/* Verleih */
const RK = [['Allround-Schläger', 'img/rk-allround-800.webp', '3 € / Stunde', [['Balance', '320 mm'], ['Gewicht', '285 g'], ['Kopf', '645 cm²'], ['Besaitung', '16 × 19']], 'Leihschläger'], ['Junior-Schläger', 'img/rk-junior-800.webp', '2 € / Stunde', [['Länge', '25 Zoll'], ['Gewicht', '240 g'], ['Alter', '8–11 Jahre']], 'Leihschläger'], ['Dose Bälle', 'img/rk-baelle-800.webp', '5 € / Dose', [['Inhalt', '4 Bälle'], ['Zustand', 'neu'], ['Belag', 'Allwetter']], 'Dose Bälle'], ['Ballmaschine', 'img/rk-maschine-800.webp', '8 € / Stunde', [['Bälle', '150'], ['Tempo', 'bis 110 km/h'], ['Akku', '4 h']], 'Ballmaschine']];
$('#rentals').innerHTML = RK.map(([n, img, pr, specs, key], i) => `<article class="rk"><img src="${img}" alt="${n}" width="800" height="600" loading="lazy"><div><b>${n}</b><span class="pr">${pr}</span><dl>${specs.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><button type="button" data-rk="${key}" data-i="${i}" aria-pressed="false">Zur Platzbuchung</button></div></article>`).join('');
function syncRentCards() { $$('[data-rk]').forEach(b => { const on = st.rent[b.dataset.rk] > 0; b.setAttribute('aria-pressed', on); b.textContent = on ? `✓ ${st.rent[b.dataset.rk]}× dabei` : 'Zur Platzbuchung'; }); }
$('#rentals').addEventListener('click', e => { const b = e.target.closest('[data-rk]'); if (!b) return; const k = b.dataset.rk; st.rent[k] = st.rent[k] ? 0 : 1; syncRentCards(); toast(st.rent[k] ? `${k} kommt zur nächsten Platzbuchung` : `${k} entfernt`); });

/* ================= MEHR: Ausweis + Tor ================= */
(function qr() {
  const N = 25, cells = [], r = rnd;
  const finder = (x, y) => { for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) cells.push([x + i, y + j, i === 0 || j === 0 || i === 6 || j === 6 || (i > 1 && i < 5 && j > 1 && j < 5)]); };
  finder(0, 0); finder(N - 7, 0); finder(0, N - 7);
  const inF = (x, y) => (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
  let s = 1024;
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) { if (inF(x, y)) continue; if (x === 6 || y === 6) { cells.push([x, y, (x + y) % 2 === 0]); continue; } cells.push([x, y, r(s++ * 3.7) > .52]); }
  $('#qr').innerHTML = `<svg viewBox="0 0 ${N} ${N}" shape-rendering="crispEdges" aria-hidden="true">${cells.filter(c => c[2]).map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1" fill="#24262a"/>`).join('')}</svg>`;
})();
const gate = $('#gate');
$('#gateBtn').addEventListener('click', () => {
  gate.hidden = false; gate.classList.remove('is-ok'); $('#gateTxt').textContent = 'Handy ans Lesegerät halten …';
  setTimeout(() => $('#gateClose').focus(), 50);
  setTimeout(() => { gate.classList.add('is-ok'); $('#gateTxt').textContent = 'Erkannt'; const U = upcoming().find(b => b.type === 'platz' && offOf(b.date) === 0); $('#gateSub').textContent = U ? `Tor ist offen. Platz ${U.court} um ${U.hour}:00 wartet.` : 'Tor ist offen. Viel Spaß auf dem Platz.'; if (navigator.vibrate) navigator.vibrate(60); }, 1500);
});
function closeGate() { gate.hidden = true; }
$('#gateClose').addEventListener('click', closeGate);
$('#demoReset').addEventListener('click', () => { localStorage.removeItem(KEY); localStorage.removeItem(SEEN); renderMap(); renderNext(); renderLists(); toast('Demo zurückgesetzt'); });

/* ---------- Start ---------- */
renderMap(); renderNext(); renderLists(); renderT(); renderDeck(); syncRentCards();
go(location.hash.slice(1) || 'home', false);
addEventListener('resize', () => { if (desk()) scrim.classList.remove('is-on'); else if (st.c) scrim.classList.add('is-on'); renderNext(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
})();
