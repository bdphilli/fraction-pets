import { SKILLS, SKILL_BY_ID, tierFor } from './skills.js';
import { CATALOG, CATALOG_BY_ID, petSVG, silhouetteSVG, makePet, tickPet, mood, giveXP, xpForLevel, MAX_LEVEL, LEVEL_REWARDS, rescueCost } from './pets.js';
import { load, save, reset, skillStat, starsFor, accuracy } from './storage.js';
import { sfx, speak, configure, stopSpeaking, canSpeak } from './audio.js';
import { shadeModel } from './visuals.js';
import { fh, shuffle } from './fractions.js';

const app = document.getElementById('app');
let S = load();
configure(S.settings);

const LESSON_LEN = 8;
const PAWS_CORRECT = 3;
const XP_CORRECT = 12;
const CARE = {
  feed: { label: 'Feed', icon: '🍖', cost: 4, stat: 'hunger', amt: 35, xp: 5, msg: 'Yum yum!' },
  bath: { label: 'Bath', icon: '🛁', cost: 3, stat: 'clean', amt: 45, xp: 5, msg: 'So fresh and clean!' },
  play: { label: 'Play', icon: '🎾', cost: 2, stat: 'happy', amt: 30, xp: 5, msg: 'Wheee! That was fun!' },
};

const persist = () => save(S);
const activePet = () => S.pets.find((p) => p.id === S.activePetId) || S.pets[0];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, root = app) => root.querySelector(sel);
const $$ = (sel, root = app) => [...root.querySelectorAll(sel)];

function petSound(p) { sfx(CATALOG_BY_ID[p.catId].species === 'dog' ? 'woof' : 'meow'); }

function isUnlocked(i) {
  if (S.settings.unlockAll || i === 0) return true;
  const prev = S.skills[SKILLS[i - 1].id];
  return !!prev && (starsFor(prev) >= 1 || prev.attempts >= 16);
}

// ---------- shell ----------

function topBar(title = '', back = null) {
  return `<header class="topbar">
    ${back ? `<button class="icon-btn" data-go="${back}" aria-label="Back">⬅️</button>` : '<span class="logo">🐾 Fraction Pets</span>'}
    <span class="tb-title">${title}</span>
    <span class="paws" id="paws">🐾 <b>${S.paws}</b></span>
    <button class="icon-btn" id="tgl-sound" aria-label="Sound">${S.settings.sound ? '🔔' : '🔕'}</button>
    ${canSpeak() ? `<button class="icon-btn ${S.settings.narration ? 'on' : ''}" id="tgl-voice" aria-label="Read aloud">🗣️</button>` : ''}
  </header>`;
}

function bindTopBar() {
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => { sfx('tap'); go(b.dataset.go); }));
  const ts = $('#tgl-sound');
  ts && ts.addEventListener('click', () => { S.settings.sound = !S.settings.sound; configure(S.settings); persist(); ts.textContent = S.settings.sound ? '🔔' : '🔕'; sfx('tap'); });
  const tv = $('#tgl-voice');
  tv && tv.addEventListener('click', () => {
    S.settings.narration = !S.settings.narration; configure(S.settings); persist();
    tv.classList.toggle('on', S.settings.narration);
    toast(S.settings.narration ? 'Read aloud is ON' : 'Read aloud is OFF');
    if (S.settings.narration) speak('I will read questions out loud.');
  });
}

function bumpPaws(delta) {
  S.paws += delta;
  const el = $('#paws');
  if (el) { el.innerHTML = `🐾 <b>${S.paws}</b>`; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
}

function toast(msg) {
  document.querySelectorAll('.toast').forEach((x) => x.remove());
  const t = document.createElement('div');
  t.className = 'toast'; t.innerHTML = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2200);
}

function modal(html, { onClose } = {}) {
  const m = document.createElement('div');
  m.className = 'modal-bg';
  m.innerHTML = `<div class="modal">${html}</div>`;
  document.body.appendChild(m);
  const close = () => { m.remove(); onClose && onClose(); };
  m.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => { sfx('tap'); close(); }));
  return { el: m, close };
}

function confetti() {
  const box = document.createElement('div');
  box.className = 'confetti';
  const colors = ['#8fcdf2', '#f7a8cb', '#c8a8f0', '#ffd45e'];
  for (let i = 0; i < 40; i++) {
    const s = document.createElement('i');
    s.style.left = Math.random() * 100 + '%';
    s.style.background = colors[i % colors.length];
    s.style.animationDelay = Math.random() * 0.5 + 's';
    s.style.transform = `rotate(${Math.random() * 360}deg)`;
    box.appendChild(s);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 2600);
}

function celebrateLevels(pet, levels, then) {
  if (!levels.length) return then && then();
  const lvl = levels[levels.length - 1];
  const rewards = levels.map((l) => LEVEL_REWARDS[l]).filter(Boolean);
  sfx('levelup'); confetti();
  modal(`<div class="levelup">
      <h2>Level up!</h2>
      <div class="pet-stage">${petSVG(pet, { size: 200, mood: 'joy', anim: 'bounce' })}</div>
      <p class="big-text">${esc(pet.name)} is now <b>level ${lvl}</b>${lvl >= MAX_LEVEL ? ' (max!)' : ''}!</p>
      ${rewards.length ? `<p>New look: ${rewards.map((r) => r.label).join(' and ')}! ✨</p>` : ''}
      <button class="btn big pink" data-close>Yay!</button>
    </div>`, { onClose: then });
}

// ---------- router ----------

let cleanup = null;
function go(screen, arg) {
  stopSpeaking();
  if (cleanup) { cleanup(); cleanup = null; }
  window.scrollTo(0, 0);
  const screens = { welcome, home, map, learn, practice, results, bonus, rescue, parent, family };
  (screens[screen] || home)(arg);
}

// ---------- welcome / first pet ----------

function welcome() {
  let choice = null;
  app.innerHTML = `<main class="screen welcome">
    <h1 class="title">🐾 Fraction Pets 🐾</h1>
    <p class="lead">Solve fraction puzzles to care for your pets, help them level up, and rescue new friends!</p>
    <label class="field">What is your name?<input id="pname" maxlength="16" placeholder="Your name" value="${esc(S.player || '')}" autocomplete="off"></label>
    <h2>Choose your first pet</h2>
    <div class="starter">
      ${['biscuit', 'mochi'].map((id) => {
        const c = CATALOG_BY_ID[id];
        return `<button class="starter-card" data-id="${id}">${petSVG({ catId: id, level: 1, name: c.name }, { size: 170 })}<b>${c.name}</b><span>${c.breed}</span></button>`;
      }).join('')}
    </div>
    <button class="btn big purple" id="start" disabled>Let's go!</button>
  </main>`;
  $$('.starter-card').forEach((b) => b.addEventListener('click', () => {
    choice = b.dataset.id;
    $$('.starter-card').forEach((x) => x.classList.toggle('sel', x === b));
    $('#start').disabled = false;
    petSound({ catId: choice });
  }));
  $('#start').addEventListener('click', () => {
    S.player = $('#pname').value.trim();
    const p = makePet(choice);
    S.pets = [p]; S.activePetId = p.id; S.paws = 10;
    persist();
    sfx('correct');
    go('home');
    toast(`${p.name} is so happy to meet you${S.player ? ', ' + esc(S.player) : ''}! 💕`);
  });
}

// ---------- home / pet room ----------

function statBar(label, icon, v, cls) {
  return `<div class="stat"><span>${icon} ${label}</span><div class="meter ${cls}"><i style="width:${v}%"></i></div></div>`;
}

function home() {
  if (!S.pets.length) return go('welcome');
  S.pets.forEach((p) => tickPet(p));
  persist();
  const p = activePet();
  const c = CATALOG_BY_ID[p.catId];
  const need = xpForLevel(p.level);
  app.innerHTML = `${topBar(S.player ? `Hi, ${esc(S.player)}!` : '')}
  <main class="screen home">
    <section class="room card">
      <div class="room-head">
        <div><h2>${esc(p.name)}</h2><span class="breed">${c.breed} · Level ${p.level}</span></div>
        <button class="btn small ghost" id="rename">✏️ Rename</button>
      </div>
      <div class="pet-stage" id="pet-stage">${petSVG(p, { size: 230, mood: mood(p), anim: 'idle' })}</div>
      <div class="xp"><span>⭐ Level ${p.level}</span><div class="meter xp-m"><i style="width:${p.level >= MAX_LEVEL ? 100 : Math.round((p.xp / need) * 100)}%"></i></div><span class="xp-num">${p.level >= MAX_LEVEL ? 'MAX' : `${p.xp}/${need} XP`}</span></div>
      <div class="stats">
        ${statBar('Tummy', '🍖', p.hunger, 'm-pink')}
        ${statBar('Happy', '💗', p.happy, 'm-purple')}
        ${statBar('Clean', '🫧', p.clean, 'm-blue')}
      </div>
      <div class="care">
        ${Object.entries(CARE).map(([k, a]) => `<button class="care-btn" data-care="${k}"><span class="ci">${a.icon}</span>${a.label}<small>🐾 ${a.cost}</small></button>`).join('')}
      </div>
      <p class="hint-text">Tap ${esc(p.name)} for a pet! 💕</p>
    </section>
    <section class="actions">
      <button class="big-action blue" data-go="map"><span>📚</span>Learn &amp; Earn<small>Solve puzzles, earn 🐾</small></button>
      <button class="big-action pink" data-go="bonus"><span>⏱️</span>Bonus Round<small>Beat the clock (optional)</small></button>
      <button class="big-action purple" data-go="rescue"><span>🏠</span>Rescue Center<small>Adopt a new friend</small></button>
      <button class="big-action lav" data-go="family"><span>👨‍👩‍👧</span>My Pets<small>${S.pets.length} pet${S.pets.length > 1 ? 's' : ''}</small></button>
    </section>
    <button class="parent-link" id="parent">👪 Grown-ups</button>
  </main>`;
  bindTopBar();
  $('#parent').addEventListener('click', () => go('parent'));
  $('#rename').addEventListener('click', () => renamePet(p, () => go('home')));
  $('#pet-stage').addEventListener('click', () => {
    petSound(p);
    p.happy = Math.min(100, p.happy + 2); persist();
    $('#pet-stage').innerHTML = petSVG(p, { size: 230, mood: 'joy', anim: 'bounce' }) + '<span class="heart-pop">💕</span>';
    setTimeout(() => { const st = $('#pet-stage'); if (st) st.innerHTML = petSVG(p, { size: 230, mood: mood(p), anim: 'idle' }); }, 1200);
  });
  $$('[data-care]').forEach((b) => b.addEventListener('click', () => {
    const a = CARE[b.dataset.care];
    if (p[a.stat] >= 100) return toast(`${esc(p.name)} does not need that right now!`);
    if (S.paws < a.cost) return toast(`You need ${a.cost} 🐾. Solve some puzzles to earn more!`);
    bumpPaws(-a.cost);
    p[a.stat] = Math.min(100, p[a.stat] + a.amt);
    const lv = giveXP(p, a.xp);
    persist();
    sfx('coin'); petSound(p);
    $('#pet-stage').innerHTML = petSVG(p, { size: 230, mood: 'joy', anim: 'bounce' }) + `<span class="heart-pop">${a.icon}</span>`;
    toast(`${a.msg} +${a.xp} XP`);
    setTimeout(() => celebrateLevels(p, lv, () => go('home')), 1000);
  }));
}

function renamePet(p, then) {
  const m = modal(`<h2>Name your pet</h2><input id="newname" maxlength="14" value="${esc(p.name)}" autocomplete="off"><div class="row"><button class="btn ghost" data-close>Cancel</button><button class="btn purple" id="saveName">Save</button></div>`);
  const inp = m.el.querySelector('#newname'); inp.focus(); inp.select();
  m.el.querySelector('#saveName').addEventListener('click', () => {
    const v = inp.value.trim(); if (v) p.name = v; persist(); m.close(); then && then();
  });
}

// ---------- family ----------

function family() {
  app.innerHTML = `${topBar('My Pets', 'home')}<main class="screen family">
    <p class="lead">Tap a pet to make them your buddy. Your buddy earns XP when you solve puzzles!</p>
    <div class="pet-grid">${S.pets.map((p) => { tickPet(p); return `<button class="pet-card ${p.id === S.activePetId ? 'sel' : ''}" data-id="${p.id}">
      ${petSVG(p, { size: 130, mood: mood(p) })}<b>${esc(p.name)}</b><span>Level ${p.level} · ${CATALOG_BY_ID[p.catId].breed}</span>${p.id === S.activePetId ? '<em>Buddy</em>' : ''}</button>`; }).join('')}
      <button class="pet-card add" data-go="rescue"><span class="plus">＋</span><b>Rescue a pet</b></button>
    </div></main>`;
  bindTopBar();
  $$('.pet-card[data-id]').forEach((b) => b.addEventListener('click', () => {
    S.activePetId = b.dataset.id; persist();
    const p = activePet(); petSound(p); toast(`${esc(p.name)} is your buddy now!`); go('home');
  }));
}

// ---------- rescue ----------

function rescue() {
  const owned = new Set(S.pets.map((p) => p.catId));
  const waiting = CATALOG.filter((c) => !owned.has(c.id));
  const cost = rescueCost(S.rescued || 0);
  const showN = waiting.slice(0, 3);
  app.innerHTML = `${topBar('Rescue Center', 'home')}<main class="screen rescue">
    ${waiting.length ? `<p class="lead">These animals need a loving home. Rescuing a pet costs <b>🐾 ${cost}</b>.</p>
    <div class="pet-grid">${showN.map((c) => `<div class="rescue-card card">
      ${petSVG({ catId: c.id, level: 1, name: c.name }, { size: 140, mood: 'sad' })}
      <b>${c.name}</b><span class="breed">${c.breed}</span><p>${c.story}</p>
      <button class="btn ${S.paws >= cost ? 'pink' : 'ghost'}" data-rescue="${c.id}">${S.paws >= cost ? 'Rescue!' : `Need 🐾 ${cost - S.paws} more`}</button>
    </div>`).join('')}</div>
    ${waiting.length > 3 ? `<p class="muted">${waiting.length - 3} more animals are waiting at the back...</p><div class="silos">${waiting.slice(3, 9).map((c) => silhouetteSVG(c.id, 70)).join('')}</div>` : ''}`
    : `<div class="card center"><h2>Every animal has a home! 🏡</h2><p>You rescued them all. Amazing!</p></div>`}
  </main>`;
  bindTopBar();
  $$('[data-rescue]').forEach((b) => b.addEventListener('click', () => {
    if (S.paws < cost) { sfx('wrong'); return toast('Solve more puzzles to earn 🐾!'); }
    const c = CATALOG_BY_ID[b.dataset.rescue];
    bumpPaws(-cost);
    const p = makePet(c.id);
    S.pets.push(p); S.rescued = (S.rescued || 0) + 1; persist();
    sfx('levelup'); confetti();
    const m = modal(`<div class="levelup"><h2>You rescued ${c.name}!</h2>
      <div class="pet-stage">${petSVG(p, { size: 200, mood: 'joy', anim: 'bounce' })}</div>
      <p>${c.name} has a forever home now. 💕</p>
      <label class="field">Give them a name:<input id="rname" maxlength="14" value="${c.name}" autocomplete="off"></label>
      <div class="row"><button class="btn purple" id="mkbuddy">Make my buddy</button><button class="btn ghost" id="done">Done</button></div></div>`);
    const finish = (buddy) => {
      const v = m.el.querySelector('#rname').value.trim(); if (v) p.name = v;
      if (buddy) S.activePetId = p.id;
      persist(); m.close(); go(buddy ? 'home' : 'family');
    };
    m.el.querySelector('#mkbuddy').addEventListener('click', () => finish(true));
    m.el.querySelector('#done').addEventListener('click', () => finish(false));
  }));
}

// ---------- skill map ----------

function stars(n) { return `<span class="stars">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}</span>`; }

function map() {
  const groups = ['Fundamentals', 'Operations'];
  app.innerHTML = `${topBar('Learn & Earn', 'home')}<main class="screen map">
    ${groups.map((g) => `<h2 class="group">${g === 'Fundamentals' ? '🧱 Building Blocks' : '🚀 Fraction Math'}</h2>
    <div class="skill-grid">${SKILLS.map((s, i) => ({ s, i })).filter(({ s }) => s.group === g).map(({ s, i }) => {
      const st = S.skills[s.id]; const open = isUnlocked(i); const n = starsFor(st);
      return `<button class="skill ${open ? '' : 'locked'} ${n === 3 ? 'mastered' : ''}" data-skill="${s.id}" ${open ? '' : 'aria-disabled="true"'}>
        <span class="sk-emoji">${open ? s.emoji : '🔒'}</span><b>${s.name}</b><small>${open ? s.blurb : `Earn a ★ in ${SKILLS[i - 1].name} to unlock`}</small>${open ? stars(n) : ''}</button>`;
    }).join('')}</div>`).join('')}
  </main>`;
  bindTopBar();
  $$('.skill').forEach((b) => b.addEventListener('click', () => {
    if (b.classList.contains('locked')) { sfx('wrong'); return toast('Finish the skill before this one to unlock it!'); }
    sfx('tap');
    const st = S.skills[b.dataset.skill];
    go(st && st.attempts > 0 ? 'practice' : 'learn', b.dataset.skill);
  }));
}

// ---------- learn ----------

function learn(skillId) {
  const s = SKILL_BY_ID[skillId];
  let i = 0;
  const render = () => {
    app.innerHTML = `${topBar(s.name, 'map')}<main class="screen learn">
      <div class="card learn-card"><div class="learn-emoji">${s.emoji}</div>${s.learn[i]}</div>
      <div class="dots">${s.learn.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="row">
        <button class="btn ghost" id="say">🔊 Read to me</button>
        ${i > 0 ? '<button class="btn ghost" id="prev">Back</button>' : ''}
        ${i < s.learn.length - 1 ? '<button class="btn big purple" id="next">Next</button>' : '<button class="btn big pink" id="go">Start practice! 🐾</button>'}
      </div></main>`;
    bindTopBar();
    const text = $('.learn-card').innerText;
    if (S.settings.narration) speak(text);
    $('#say').addEventListener('click', () => speak($('.learn-card').innerText, true));
    $('#prev') && $('#prev').addEventListener('click', () => { i--; sfx('tap'); render(); });
    $('#next') && $('#next').addEventListener('click', () => { i++; sfx('tap'); render(); });
    $('#go') && $('#go').addEventListener('click', () => go('practice', skillId));
  };
  render();
}

// ---------- practice engine ----------

function renderQuestionUI(q, mount, onAnswerReady) {
  // Returns getAnswer() for the current input type.
  const area = document.createElement('div');
  area.className = 'answer-area';
  mount.appendChild(area);
  let get = () => null;

  if (q.type === 'mc') {
    let chosen = null;
    area.innerHTML = `<div class="choices n${q.choices.length}">${q.choices.map((c, i) => `<button class="choice" data-i="${i}">${c.html}</button>`).join('')}</div>`;
    area.querySelectorAll('.choice').forEach((b) => b.addEventListener('click', () => {
      if (b.disabled) return;
      sfx('tap');
      area.querySelectorAll('.choice').forEach((x) => x.classList.toggle('sel', x === b));
      chosen = q.choices[Number(b.dataset.i)];
      onAnswerReady(true, true);
    }));
    get = () => chosen;
  } else if (q.type === 'shade') {
    const model = shadeModel(q.kind, q.d, { onChange: (n) => { counter.textContent = `${n} of ${q.d} shaded`; onAnswerReady(n > 0); } });
    area.appendChild(model.el);
    const counter = document.createElement('p'); counter.className = 'counter'; counter.textContent = `0 of ${q.d} shaded`;
    area.appendChild(counter);
    const clr = document.createElement('button'); clr.className = 'btn small ghost'; clr.textContent = 'Clear';
    clr.addEventListener('click', () => model.reset());
    area.appendChild(clr);
    get = () => model.getCount();
  } else if (q.type === 'order') {
    let items = q.items.slice();
    let selected = -1;
    const draw = () => {
      area.innerHTML = `<div class="order-row">${items.map((f, i) => `<div class="tile ${i === selected ? 'sel' : ''}" data-i="${i}">${fh(f)}</div>${i < items.length - 1 ? '<span class="lt">&lt;</span>' : ''}`).join('')}</div><p class="muted small">Drag tiles, or tap two tiles to swap them.</p>`;
      bindDrag();
    };
    const bindDrag = () => {
      const row = area.querySelector('.order-row');
      area.querySelectorAll('.tile').forEach((t) => {
        t.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          const from = Number(t.dataset.i);
          const startX = e.clientX, startY = e.clientY;
          let moved = false;
          t.setPointerCapture(e.pointerId);
          t.classList.add('dragging');
          const move = (ev) => {
            const dx = ev.clientX - startX, dy = ev.clientY - startY;
            if (Math.abs(dx) + Math.abs(dy) > 8) moved = true;
            t.style.transform = `translate(${dx}px, ${dy}px) scale(1.08)`;
          };
          const up = (ev) => {
            t.releasePointerCapture(e.pointerId);
            t.removeEventListener('pointermove', move); t.removeEventListener('pointerup', up); t.removeEventListener('pointercancel', up);
            t.classList.remove('dragging'); t.style.transform = '';
            if (moved) {
              // find closest tile slot by x
              const tiles = [...row.querySelectorAll('.tile')];
              let best = from, bestD = Infinity;
              tiles.forEach((o, idx) => { const r = o.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - ev.clientX) + Math.abs(r.top + r.height / 2 - ev.clientY) * 0.3; if (d < bestD) { bestD = d; best = idx; } });
              if (best !== from) { const [x] = items.splice(from, 1); items.splice(best, 0, x); sfx('tap'); }
              selected = -1;
            } else if (selected === -1) { selected = from; sfx('tap'); }
            else if (selected === from) { selected = -1; }
            else { [items[selected], items[from]] = [items[from], items[selected]]; selected = -1; sfx('tap'); }
            draw(); onAnswerReady(true);
          };
          t.addEventListener('pointermove', move); t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up);
        });
      });
    };
    draw();
    onAnswerReady(true);
    get = () => items;
  } else {
    // Typed answer with on-screen keypad
    const isFrac = q.type === 'fraction';
    const fields = isFrac ? (q.allowMixed ? ['w', 'n', 'd'] : ['n', 'd']) : ['v'];
    const vals = Object.fromEntries(fields.map((f) => [f, '']));
    let focus = isFrac ? (q.forceMixed ? 'w' : 'n') : 'v';
    const box = (f, cls = '') => `<button class="ibox ${cls} ${focus === f ? 'focus' : ''} ${vals[f] === '' ? 'empty' : ''}" data-f="${f}">${vals[f] || (f === 'w' ? '' : '')}</button>`;
    const draw = () => {
      area.querySelector('.entry').innerHTML = isFrac
        ? `${q.allowMixed ? `<div class="wbox">${box('w', 'whole-box')}<small>whole<br>(if any)</small></div>` : ''}<div class="fbox">${box('n')}<div class="fline"></div>${box('d')}</div>`
        : box('v', 'num-box');
      area.querySelectorAll('.ibox').forEach((b) => b.addEventListener('click', () => { focus = b.dataset.f; sfx('tap'); draw(); }));
      const ready = isFrac ? (vals.n !== '' && vals.d !== '') || (vals.w !== undefined && vals.w !== '' && vals.n === '' && vals.d === '') : vals.v !== '';
      onAnswerReady(ready);
    };
    area.innerHTML = `<div class="entry"></div><div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `<button data-k="${k}">${k}</button>`).join('')}
      <button data-k="del" class="kdel">⌫</button><button data-k="0">0</button>${isFrac ? '<button data-k="next" class="knext">Next box ⤵</button>' : '<button disabled></button>'}</div>`;
    area.querySelectorAll('.keypad button[data-k]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.k; sfx('tap');
      if (k === 'del') vals[focus] = vals[focus].slice(0, -1);
      else if (k === 'next') focus = fields[(fields.indexOf(focus) + 1) % fields.length];
      else if (vals[focus].length < 3) vals[focus] += k;
      draw();
    }));
    draw();
    get = () => isFrac ? { w: vals.w ? Number(vals.w) : NaN, n: vals.n !== '' ? Number(vals.n) : NaN, d: vals.d !== '' ? Number(vals.d) : NaN } : { v: vals.v !== '' ? Number(vals.v) : NaN };
  }
  return { get, area };
}

function grade(q, ans) {
  if (q.type === 'mc') {
    if (!ans) return { ok: false, incomplete: true };
    return ans.ok ? { ok: true } : { ok: false, mistake: q.mistakeFor ? q.mistakeFor(ans.key) : null };
  }
  return q.check(ans);
}

function recordAttempt(skillId, ok, mistake) {
  const st = skillStat(S, skillId);
  st.attempts++; if (ok) st.correct++;
  st.history.push(!!ok); if (st.history.length > 40) st.history.shift();
  if (mistake) st.mistakes[mistake] = (st.mistakes[mistake] || 0) + 1;
  st.lastPracticed = Date.now();
  st.stars = starsFor(st);
}

function practice(skillId) {
  const s = SKILL_BY_ID[skillId];
  const session = { skillId, idx: 0, correct: 0, firstTry: 0, paws: 0, xp: 0, levels: [], start: Date.now(), streak: 0, retryQueue: [] };
  const pet = activePet();

  const next = () => {
    if (session.idx >= LESSON_LEN) return finish();
    const tier = tierFor(S.skills[skillId]);
    const q = s.gen(tier);
    q.skill = skillId;
    showQuestion(q);
  };

  const showQuestion = (q) => {
    let tries = 0;
    if (window.__fp) window.__fp.q = q;
    app.innerHTML = `${topBar(s.name, 'map')}<main class="screen practice">
      <div class="progress">${Array.from({ length: LESSON_LEN }, (_, i) => `<i class="${i < session.idx ? 'done' : i === session.idx ? 'now' : ''}"></i>`).join('')}</div>
      <div class="q-layout">
        <section class="card q-card">
          <div class="q-top"><button class="icon-btn" id="say" aria-label="Read question">🔊</button><button class="btn small ghost" id="hint">💡 Hint</button></div>
          <div class="prompt">${q.prompt}</div>
          ${q.visual ? `<div class="visual ${q.hideVisualUntilHint ? 'hidden' : ''}">${q.visual}</div>` : ''}
          <div id="mount"></div>
          <div class="feedback" id="fb"></div>
          <div class="row"><button class="btn big purple" id="check" disabled>Check</button></div>
        </section>
        <aside class="buddy" id="buddy">${petSVG(pet, { size: 120, mood: 'happy', anim: 'idle' })}<span class="bubble" id="bubble">You can do it!</span></aside>
      </div></main>`;
    bindTopBar();
    const checkBtn = $('#check');
    const ui = renderQuestionUI(q, $('#mount'), (ready, autoFocus) => { checkBtn.disabled = !ready; if (autoFocus) checkBtn.focus({ preventScroll: true }); });
    const sayIt = (force) => speak(q.say || $('.prompt').innerText, force);
    sayIt(false);
    $('#say').addEventListener('click', () => sayIt(true));
    $('#hint').addEventListener('click', () => {
      sfx('tap');
      const v = $('.visual'); if (v) v.classList.remove('hidden');
      $('#fb').innerHTML = `<div class="hintbox">💡 ${q.steps[0]}</div>`;
      q.usedHint = true;
      speak($('#fb').innerText, false);
    });
    const buddy = (m, text) => { $('#buddy').innerHTML = `${petSVG(pet, { size: 120, mood: m, anim: m === 'joy' ? 'bounce' : 'idle' })}<span class="bubble">${text}</span>`; };

    const onCheck = () => {
      if (checkBtn.dataset.mode === 'next') { session.idx++; return next(); }
      const ans = ui.get();
      const r = grade(q, ans);
      if (r.incomplete) { toast(r.note || 'Finish your answer first!'); return; }
      tries++;
      const fb = $('#fb');
      if (r.ok) {
        const first = tries === 1;
        if (first) { session.firstTry++; session.streak++; } else session.streak = 0;
        session.correct++;
        if (first) recordAttempt(skillId, true, null);
        let paws = first ? PAWS_CORRECT : 1;
        if (first && session.streak > 0 && session.streak % 3 === 0) paws += 2;
        const xp = first ? XP_CORRECT : 5;
        session.paws += paws; session.xp += xp;
        bumpPaws(paws);
        session.levels.push(...giveXP(pet, xp));
        persist();
        sfx('correct'); petSound(pet);
        const praise = shuffle(['Pawsome!', 'Great job!', 'You got it!', 'Purr-fect!', 'Amazing!', 'Super smart!'])[0];
        fb.innerHTML = `<div class="good">🎉 ${praise} <span class="earn">+${paws} 🐾 +${xp} XP</span>${r.note ? `<div class="note">${r.note}</div>` : ''}${session.streak >= 3 && session.streak % 3 === 0 ? '<div class="note">🔥 Streak bonus +2 🐾</div>' : ''}</div>`;
        buddy('joy', praise);
        speak(praise + (r.note ? ' ' + fb.querySelector('.note').innerText : ''), false);
        lockInputs();
        checkBtn.textContent = session.idx >= LESSON_LEN - 1 ? 'Finish' : 'Next ➜';
        checkBtn.dataset.mode = 'next'; checkBtn.disabled = false;
      } else if (tries === 1) {
        recordAttempt(skillId, false, r.mistake);
        session.streak = 0;
        sfx('wrong');
        fb.innerHTML = `<div class="bad">Not quite. Try again! ${r.note ? `<div class="note">${r.note}</div>` : ''}<div class="hintbox">💡 ${q.steps[0]}</div></div>`;
        buddy('ok', 'Hmm, let’s try again!');
        speak('Not quite. Try again! ' + fb.innerText, false);
        const v = $('.visual'); if (v) v.classList.remove('hidden');
        if (q.type === 'mc') $$('.choice.sel').forEach((b) => { b.classList.add('wrong'); b.classList.remove('sel'); b.disabled = true; });
        if (q.type === 'mc') checkBtn.disabled = true;
        setTimeout(() => { const f = $('#fb'); f && f.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 50);
      } else {
        if (r.mistake) { const st = skillStat(S, skillId); st.mistakes[r.mistake] = (st.mistakes[r.mistake] || 0) + 1; }
        persist();
        sfx('wrong');
        session.streak = 0;
        fb.innerHTML = `<div class="steps"><h3>Let's work it out together 🐾</h3><ol>${q.steps.map((x) => `<li>${x}</li>`).join('')}</ol></div>`;
        buddy('ok', 'We’ll get the next one!');
        speak("Let's work it out together. " + fb.innerText, false);
        if (q.type === 'mc') $$('.choice').forEach((b, i) => { b.disabled = true; if (b.classList.contains('sel')) b.classList.replace('sel', 'wrong'); if (q.choices[i].ok) b.classList.add('right'); });
        lockInputs();
        checkBtn.textContent = session.idx >= LESSON_LEN - 1 ? 'Finish' : 'Next ➜';
        checkBtn.dataset.mode = 'next'; checkBtn.disabled = false;
      }
    };
    const lockInputs = () => {
      const a = $('.answer-area'); if (a) a.classList.add('locked');
      setTimeout(() => { const b = $('#check'); b && b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 50);
    };
    checkBtn.addEventListener('click', onCheck);
  };

  const finish = () => {
    const secs = Math.round((Date.now() - session.start) / 1000);
    let bonus = 5; if (session.firstTry === LESSON_LEN) bonus += 10;
    S.paws += bonus; session.paws += bonus;
    S.sessions.push({ at: Date.now(), skill: skillId, firstTry: session.firstTry, total: LESSON_LEN, secs, kind: 'lesson' });
    if (S.sessions.length > 200) S.sessions.shift();
    persist();
    go('results', { session, bonus });
  };

  next();
}

function results({ session, bonus }) {
  const s = SKILL_BY_ID[session.skillId];
  const pet = activePet();
  const st = S.skills[session.skillId];
  const perfect = session.firstTry === LESSON_LEN;
  app.innerHTML = `${topBar('Great work!')}<main class="screen results">
    <div class="card center">
      <h1>${perfect ? 'PERFECT! 🌟' : session.firstTry >= 6 ? 'Awesome job! 🎉' : 'Nice practice! 💪'}</h1>
      <div class="pet-stage">${petSVG(pet, { size: 190, mood: 'joy', anim: 'bounce' })}</div>
      <p class="big-text">${session.firstTry} of ${LESSON_LEN} right on the first try</p>
      <p>${s.name}: ${stars(starsFor(st))}</p>
      <div class="earned"><div><b>+${session.paws}</b><span>🐾 paws (incl. ${bonus} bonus)</span></div><div><b>+${session.xp}</b><span>XP for ${esc(pet.name)}</span></div></div>
      <div class="row"><button class="btn big pink" id="again">Play again</button><button class="btn big purple" data-go="home">Visit ${esc(pet.name)}</button><button class="btn ghost" data-go="map">Skills</button></div>
    </div></main>`;
  bindTopBar();
  sfx(perfect ? 'levelup' : 'correct');
  if (perfect) confetti();
  $('#again').addEventListener('click', () => go('practice', session.skillId));
  celebrateLevels(pet, session.levels);
}

// ---------- bonus round (timed, optional) ----------

function bonus() {
  const unlocked = SKILLS.filter((_, i) => isUnlocked(i));
  app.innerHTML = `${topBar('Bonus Round', 'home')}<main class="screen bonus">
    <div class="card center">
      <h1>⏱️ Speedy Paws</h1>
      <p class="lead">Answer as many as you can in <b>60 seconds</b>. Each right answer earns 🐾 2. No penalty for wrong answers!</p>
      <p>Best score: <b>${S.bonusBest || 0}</b></p>
      <p class="muted">Bonus rounds are just for fun. Regular practice never has a timer.</p>
      <button class="btn big pink" id="startB">Start!</button>
    </div></main>`;
  bindTopBar();
  $('#startB').addEventListener('click', () => runBonus(unlocked));
}

function runBonus(skills) {
  const pet = activePet();
  let score = 0, left = 60, earned = 0;
  const end = Date.now() + 60000;
  const quickQ = () => {
    for (let k = 0; k < 30; k++) {
      const s = shuffle(skills)[0];
      const q = s.gen(Math.max(1, tierFor(S.skills[s.id]) - 1));
      if (q.type === 'mc' || q.type === 'number') { q.skill = s.id; return q; }
    }
    return SKILL_BY_ID.times.gen(1);
  };
  const timer = setInterval(() => {
    left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    const t = $('#timer'); if (t) { t.style.width = (left / 60) * 100 + '%'; }
    const tl = $('#tleft'); if (tl) tl.textContent = left;
    if (left <= 0) done();
  }, 250);
  cleanup = () => clearInterval(timer);
  const done = () => {
    clearInterval(timer); cleanup = null;
    const best = score > (S.bonusBest || 0);
    if (best) S.bonusBest = score;
    S.sessions.push({ at: Date.now(), skill: 'bonus', firstTry: score, total: score, secs: 60, kind: 'bonus' });
    const lv = giveXP(pet, score * 4);
    persist();
    sfx('levelup'); if (best) confetti();
    app.innerHTML = `${topBar('Bonus Round', 'home')}<main class="screen bonus"><div class="card center">
      <h1>Time's up!</h1><div class="pet-stage">${petSVG(pet, { size: 170, mood: 'joy', anim: 'bounce' })}</div>
      <p class="big-text">You got <b>${score}</b> right!</p>${best ? '<p class="good">🏆 New best score!</p>' : ''}
      <p>+${earned} 🐾 and +${score * 4} XP for ${esc(pet.name)}</p>
      <div class="row"><button class="btn big pink" id="again">Again!</button><button class="btn big purple" data-go="home">Home</button></div></div></main>`;
    bindTopBar();
    $('#again').addEventListener('click', () => runBonus(skills));
    celebrateLevels(pet, lv);
  };
  const show = () => {
    if (left <= 0) return;
    const q = quickQ();
    app.innerHTML = `${topBar('Speedy Paws', 'home')}<main class="screen practice bonus-run">
      <div class="timerbar"><i id="timer" style="width:${(left / 60) * 100}%"></i></div>
      <div class="bonus-head"><span>⏱️ <b id="tleft">${left}</b>s</span><span>Score: <b>${score}</b></span></div>
      <section class="card q-card"><div class="prompt">${q.prompt}</div>${q.visual && !q.hideVisualUntilHint ? `<div class="visual">${q.visual}</div>` : ''}<div id="mount"></div><div class="row"><button class="btn big purple" id="check" disabled>Check</button></div></section></main>`;
    bindTopBar();
    const btn = $('#check');
    const ui = renderQuestionUI(q, $('#mount'), (ready, auto) => { btn.disabled = !ready; if (auto && q.type === 'mc') submit(); });
    const submit = () => {
      const r = grade(q, ui.get());
      if (r.incomplete) return;
      recordAttempt(q.skill, r.ok, r.mistake);
      if (r.ok) { score++; earned += 2; bumpPaws(2); sfx('correct'); } else sfx('wrong');
      persist();
      const card = $('.q-card'); card.classList.add(r.ok ? 'flash-good' : 'flash-bad');
      setTimeout(show, r.ok ? 350 : 700);
    };
    btn.addEventListener('click', submit);
  };
  show();
}

// ---------- parent view ----------

function parent() {
  app.innerHTML = `${topBar('Grown-ups', 'home')}<main class="screen parent-gate"><div class="card center">
    <h2>👪 For grown-ups</h2><p>Press and hold the button for 3 seconds to see progress and settings.</p>
    <button class="btn big purple hold" id="hold"><i></i><span>Hold me</span></button></div></main>`;
  bindTopBar();
  const b = $('#hold');
  const label = b.querySelector('span');
  let t = null, tick = null, startAt = 0, activeId = null;
  const stop = () => {
    clearTimeout(t); clearInterval(tick); t = tick = null; activeId = null;
    b.classList.remove('holding'); label.textContent = 'Hold me';
  };
  const start = (e) => {
    e.preventDefault();
    if (t) return;
    activeId = e.pointerId;
    try { b.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    b.classList.add('holding');
    startAt = Date.now();
    label.textContent = 'Keep holding... 3';
    tick = setInterval(() => { label.textContent = `Keep holding... ${Math.max(1, 3 - Math.floor((Date.now() - startAt) / 1000))}`; }, 200);
    t = setTimeout(() => { stop(); sfx('correct'); parentDash(); }, 3000);
  };
  const end = (e) => { if (activeId === null || e.pointerId === activeId) stop(); };
  b.addEventListener('pointerdown', start);
  b.addEventListener('pointerup', end);
  b.addEventListener('pointercancel', end);
  // Stop the tablet's long-press menu, text selection and scrolling from interrupting the hold.
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  b.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  cleanup = stop;
}

function fmtDate(ts) { return ts ? new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'never'; }
function pct(x) { return x == null ? '–' : Math.round(x * 100) + '%'; }

function parentDash() {
  const all = Object.values(S.skills);
  const totalQ = all.reduce((a, s) => a + s.attempts, 0);
  const totalC = all.reduce((a, s) => a + s.correct, 0);
  const mins = Math.round(S.sessions.reduce((a, s) => a + (s.secs || 0), 0) / 60);
  const days = new Set(S.sessions.map((s) => new Date(s.at).toDateString())).size;
  const week = S.sessions.filter((s) => s.at > Date.now() - 7 * 864e5).length;
  const mistakes = {};
  SKILLS.forEach((sk) => { const st = S.skills[sk.id]; if (st) Object.entries(st.mistakes).forEach(([k, v]) => { mistakes[`${k}|${sk.name}`] = (mistakes[`${k}|${sk.name}`] || 0) + v; }); });
  const topM = Object.entries(mistakes).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const weak = SKILLS.filter((sk) => { const st = S.skills[sk.id]; return st && st.attempts >= 5 && accuracy(st) < 0.7; });
  const recent = S.sessions.slice(-10).reverse();

  app.innerHTML = `${topBar('Progress', 'home')}<main class="screen parent">
    <section class="summary">
      <div class="card kpi"><b>${totalQ}</b><span>questions answered</span></div>
      <div class="card kpi"><b>${pct(totalQ ? totalC / totalQ : null)}</b><span>first-try accuracy</span></div>
      <div class="card kpi"><b>${mins}</b><span>minutes practiced</span></div>
      <div class="card kpi"><b>${days}</b><span>days active (${week} sessions this week)</span></div>
    </section>
    <section class="card">
      <h2>Needs attention</h2>
      ${weak.length ? `<p>Below 70% on recent questions: <b>${weak.map((w) => w.name).join(', ')}</b>.</p>` : `<p class="muted">No weak skills yet (a skill shows here after 5+ questions under 70%).</p>`}
      ${topM.length ? `<h3>Most common mistakes</h3><ul class="mistakes">${topM.map(([k, v]) => { const [m, sk] = k.split('|'); return `<li><b>${m}</b> <span class="muted">in ${sk}</span> <em>${v}×</em></li>`; }).join('')}</ul>` : ''}
    </section>
    <section class="card">
      <h2>Skill mastery</h2>
      <table class="mastery"><thead><tr><th>Skill</th><th>Stars</th><th>Recent</th><th>Total</th><th>Level now</th><th>Last</th></tr></thead><tbody>
      ${SKILLS.map((sk, i) => { const st = S.skills[sk.id]; const acc = accuracy(st); return `<tr class="${!isUnlocked(i) ? 'dim' : ''}">
        <td>${sk.emoji} ${sk.name}</td><td>${stars(starsFor(st))}</td>
        <td><div class="meter small ${acc == null ? '' : acc < 0.6 ? 'm-pink' : acc < 0.85 ? 'm-purple' : 'm-blue'}"><i style="width:${acc == null ? 0 : acc * 100}%"></i></div>${pct(acc)}</td>
        <td>${st ? `${st.correct}/${st.attempts}` : '0'}</td><td>${['', 'Easy', 'Medium', 'Hard'][tierFor(st)]}</td><td>${fmtDate(st && st.lastPracticed)}</td></tr>`; }).join('')}
      </tbody></table>
      <p class="muted small">"Recent" is accuracy on the last 15 first tries. Difficulty steps up automatically as accuracy rises.</p>
    </section>
    <section class="card">
      <h2>Recent sessions</h2>
      ${recent.length ? `<ul class="sessions">${recent.map((r) => `<li>${fmtDate(r.at)} · ${r.kind === 'bonus' ? '⏱️ Bonus round' : SKILL_BY_ID[r.skill].name} · ${r.kind === 'bonus' ? `${r.firstTry} correct` : `${r.firstTry}/${r.total} first try`} · ${Math.round(r.secs / 60) || '<1'} min</li>`).join('')}</ul>` : '<p class="muted">No sessions yet.</p>'}
    </section>
    <section class="card">
      <h2>Pets</h2><p>${S.pets.map((p) => `${esc(p.name)} (Lv ${p.level})`).join(', ')} · 🐾 ${S.paws} paws</p>
    </section>
    <section class="card settings">
      <h2>Settings</h2>
      <label class="switch"><input type="checkbox" id="s-voice" ${S.settings.narration ? 'checked' : ''} ${canSpeak() ? '' : 'disabled'}> Read questions aloud ${canSpeak() ? '' : '(not supported on this browser)'}</label>
      <label class="switch"><input type="checkbox" id="s-sound" ${S.settings.sound ? 'checked' : ''}> Sound effects</label>
      <label class="switch"><input type="checkbox" id="s-unlock" ${S.settings.unlockAll ? 'checked' : ''}> Unlock all skills</label>
      <h3>Testing tools</h3>
      <div class="row left"><button class="btn small ghost" id="give">Add 100 🐾</button><button class="btn small ghost" id="export">Download progress (JSON)</button><button class="btn small danger" id="reset">Reset everything</button></div>
      <p class="muted small">Progress is saved only in this browser on this device.</p>
    </section>
  </main>`;
  bindTopBar();
  const bindToggle = (id, key) => $(id).addEventListener('change', (e) => { S.settings[key] = e.target.checked; configure(S.settings); persist(); });
  bindToggle('#s-voice', 'narration'); bindToggle('#s-sound', 'sound'); bindToggle('#s-unlock', 'unlockAll');
  $('#give').addEventListener('click', () => { bumpPaws(100); persist(); toast('Added 100 🐾'); });
  $('#export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `fraction-pets-progress-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  });
  $('#reset').addEventListener('click', () => {
    const m = modal(`<h2>Reset everything?</h2><p>This deletes all pets, paws and progress on this device.</p><div class="row"><button class="btn ghost" data-close>Cancel</button><button class="btn danger" id="yes">Reset</button></div>`);
    m.el.querySelector('#yes').addEventListener('click', () => { reset(); S = load(); configure(S.settings); m.close(); go('welcome'); });
  });
}

// ---------- boot ----------
document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
go(S.pets.length ? 'home' : 'welcome');

// Dev hook for automated testing
window.__fp = { get state() { return S; }, go };
