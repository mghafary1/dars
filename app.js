// Study app: progress, screens, practice and tests. Works offline (localStorage), syncs when online if configured.
(function () {
  const CFG = window.APP_CONFIG || {};
  const KEY = 'study-progress-v1';
  const PRACTICE_GOAL = 10;      // correct answers to finish practice
  const TEST_LEN = 10;           // questions in a unit test
  const PASS = 0.6;              // 60% opens the next unit
  const DAY_GOAL_MIN = 120;      // about 2 hours a day

  const $ = (s) => document.querySelector(s);
  const app = () => $('#app');
  const today = () => new Date().toLocaleDateString('en-CA');
  const fa = (n) => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- state ----------
  const blank = () => ({ name: '', created: Date.now(), stars: 0, units: {}, days: {}, mistakes: [], updated: Date.now() });
  let P;
  try { P = JSON.parse(localStorage.getItem(KEY)) || blank(); } catch (e) { P = blank(); }
  const save = () => { P.updated = Date.now(); localStorage.setItem(KEY, JSON.stringify(P)); queueSync(); };
  const U = (id) => (P.units[id] = P.units[id] || { lesson: false, pDone: 0, pRight: 0, practiced: false, best: null, tests: [], passed: false });
  const D = () => (P.days[today()] = P.days[today()] || { sec: 0, answered: 0, right: 0 });

  // ---------- time tracking (counts only while she is active) ----------
  let lastInput = Date.now();
  ['click', 'keydown', 'touchstart', 'scroll'].forEach(e => addEventListener(e, () => { lastInput = Date.now(); }, { passive: true }));
  setInterval(() => {
    if (document.visibilityState === 'visible' && Date.now() - lastInput < 120000 && P.name) {
      D().sec += 15; logTick(); save(); const el = $('#todaybar'); if (el) renderTodayBar(el);
    }
  }, 15000);

  // ---------- study log (sent to the parent page only; she does not see it) ----------
  // One row per stretch of study on the same lesson. A gap of 5 minutes or a new lesson starts a new row.
  const LOGQ = 'study-log-q-v1', LOGCUR = 'study-log-cur-v1', LOG_GAP = 5 * 60000;
  let ctx = { s: '', u: '', k: 'home' }, lastFlush = 0;
  const setCtx = (s, u, k) => { ctx = { s: s ? s.id : '', u: u ? u.id : '', k }; };
  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  let herTz = ''; try { herTz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  function logTick() {
    if (!online() || !token()) return;
    const now = Date.now(), q = lsGet(LOGQ, {});
    let cur = lsGet(LOGCUR, null);
    if (!cur || cur.s !== ctx.s || cur.u !== ctx.u || now - cur.z > LOG_GAP || cur.day !== today()) {
      if (cur) cur.done = 1, q[cur.id] = cur;
      cur = { id: newId(), day: today(), a: now - 15000, z: now, sec: 0, s: ctx.s, u: ctx.u, k: ctx.k, tz: herTz };
    }
    cur.z = now; cur.sec += 15;
    if (!cur.k.split(',').includes(ctx.k)) cur.k = (cur.k + ',' + ctx.k).slice(0, 80);
    q[cur.id] = cur;
    const ids = Object.keys(q); if (ids.length > 400) ids.slice(0, ids.length - 400).forEach(i => delete q[i]);
    localStorage.setItem(LOGCUR, JSON.stringify(cur)); localStorage.setItem(LOGQ, JSON.stringify(q));
    if (now - lastFlush > 60000 || ids.some(i => q[i].done)) flushLog();
  }
  async function flushLog() {
    if (!online() || !token() || !navigator.onLine) return;
    const q = lsGet(LOGQ, {}), rows = Object.values(q).slice(0, 150);
    if (!rows.length) return;
    lastFlush = Date.now();
    try {
      const n = await rpc('study_log_put', { p_token: token(), p_rows: rows.map(({ done, ...r }) => r) });
      if (n == null) return;
      const left = lsGet(LOGQ, {});
      for (const r of rows) if (r.done && left[r.id] && left[r.id].z === r.z) delete left[r.id];
      localStorage.setItem(LOGQ, JSON.stringify(left));
    } catch (e) { /* offline or not set up yet: kept for later */ }
  }
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushLog(); });

  // ---------- online: sign-in and sync ----------
  const TOKEN_KEY = 'study-token-v1';
  const online = () => !!(CFG.supabaseUrl && CFG.supabaseKey);
  const token = () => localStorage.getItem(TOKEN_KEY);
  async function rpc(fn, body) {
    const r = await fetch(`${CFG.supabaseUrl}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: CFG.supabaseKey, Authorization: `Bearer ${CFG.supabaseKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!r.ok) throw new Error('rpc ' + r.status);
    return r.json();
  }
  // join two copies of her progress (phone and laptop) without losing work
  function merge(a, b) {
    if (!a || !a.name) return b; if (!b || !b.name) return a;
    const out = JSON.parse(JSON.stringify(a.updated >= b.updated ? a : b));
    const other = a.updated >= b.updated ? b : a;
    for (const [id, u] of Object.entries(other.units || {})) {
      const m = out.units[id];
      if (!m) { out.units[id] = u; continue; }
      m.read = m.read || u.read; m.lesson = m.lesson || u.lesson; m.practiced = m.practiced || u.practiced; m.passed = m.passed || u.passed;
      if (u.pDone > m.pDone) { m.pDone = u.pDone; m.pRight = u.pRight; }
      m.best = Math.max(m.best || 0, u.best || 0) || (m.best ?? u.best);
      const seen = new Set((m.tests || []).map(t => t.at));
      m.tests = (m.tests || []).concat((u.tests || []).filter(t => !seen.has(t.at))).sort((x, y) => x.at - y.at);
    }
    for (const [k, d] of Object.entries(other.days || {})) {
      const m = out.days[k];
      out.days[k] = !m ? d : { sec: Math.max(m.sec, d.sec), answered: Math.max(m.answered, d.answered), right: Math.max(m.right, d.right) };
    }
    out.stars = Math.max(a.stars || 0, b.stars || 0);
    // notes: keep the newest copy of each note
    out.notes = Object.assign({}, other.notes || {});
    for (const [k, n] of Object.entries((a.updated >= b.updated ? a : b).notes || {})) if (!out.notes[k] || (n.u || 0) >= (out.notes[k].u || 0)) out.notes[k] = n;
    return out;
  }
  let syncTimer = null;
  function queueSync() { if (!online() || !token()) return; clearTimeout(syncTimer); syncTimer = setTimeout(syncNow, 4000); }
  async function syncNow() {
    if (!online() || !token() || !navigator.onLine || !P.name) return;
    try {
      const ok = await rpc('study_save', { p_token: token(), p_data: P });
      if (ok === false) { localStorage.removeItem(TOKEN_KEY); return; }
      P.lastSync = Date.now(); localStorage.setItem(KEY, JSON.stringify(P));
      sendSketches();
    } catch (e) { /* offline: try again later */ }
  }
  async function pull() {
    if (!online() || !token() || !navigator.onLine) return;
    try {
      const rows = await rpc('study_load', { p_token: token() });
      if (rows && rows[0] && rows[0].data) { P = merge(P, rows[0].data); localStorage.setItem(KEY, JSON.stringify(P)); }
    } catch (e) {}
  }
  addEventListener('online', syncNow);

  function login() {
    showMenuButton(false);
    app().innerHTML = `
      <section class="card center welcome">
        <div class="big">🔐</div>
        <h1>ورود</h1>
        <p class="muted">نام کاربری و رمز خود را بنویس.</p>
        <label>نام کاربری<input id="lu" autocomplete="username" autocapitalize="off" dir="ltr" value="${esc(CFG.student || '')}"></label>
        <label>رمز (حداقل ۴ رقم)<input id="lp" type="password" inputmode="numeric" autocomplete="current-password" dir="ltr"></label>
        <label id="l2w" hidden>رمز را دوباره بنویس<input id="lp2" type="password" inputmode="numeric" autocomplete="new-password" dir="ltr"></label>
        <p id="lmsg" class="muted"></p>
        <button class="btn primary wide" id="lgo">ورود</button>
      </section>`;
    let isNew = false;
    const msg = (t) => { $('#lmsg').textContent = t; };
    const check = async () => {
      const u = $('#lu').value.trim(); if (!u) return;
      try {
        const st = await rpc('study_check', { p_user: u });
        isNew = st === 'new'; $('#l2w').hidden = !isNew;
        msg(st === null ? 'این نام کاربری پیدا نشد.' : isNew ? 'اولین بار است! یک رمز برای خودت انتخاب کن و آن را یاد داشته باش.' : '');
      } catch (e) { msg('انترنت وصل نیست. وقتی وصل شد دوباره کوشش کن.'); }
    };
    $('#lu').onchange = check; check();
    const go = async () => {
      const u = $('#lu').value.trim(), p = $('#lp').value;
      if (p.length < 4) return msg('رمز باید حداقل ۴ رقم باشد.');
      if (isNew && p !== $('#lp2').value) return msg('دو رمز یکی نیستند.');
      $('#lgo').disabled = true; msg('صبر کن…');
      try {
        const rows = await rpc('study_login', { p_user: u, p_pin: p });
        if (!rows.length) { $('#lgo').disabled = false; return msg('رمز درست نیست. دوباره کوشش کن.'); }
        if (rows[0].role !== 'student') { $('#lgo').disabled = false; return msg('این حساب برای صفحهٔ پیشرفت است، نه برای درس.'); }
        const who = u.toLowerCase(), before = localStorage.getItem('study-user-v1');
        // a different person on this device starts from their own saved progress, not the last person's
        if (before && before !== who) { P = blank(); localStorage.setItem(KEY, JSON.stringify(P)); localStorage.removeItem('study-log-q-v1'); localStorage.removeItem('study-log-cur-v1'); }
        localStorage.setItem(TOKEN_KEY, rows[0].token); localStorage.setItem('study-user-v1', who);
        await pull(); home(); syncNow();
      } catch (e) { $('#lgo').disabled = false; msg('انترنت وصل نیست. وقتی وصل شد دوباره کوشش کن.'); }
    };
    $('#lgo').onclick = go; $('#lp').onkeydown = $('#lp2').onkeydown = (e) => { if (e.key === 'Enter') go(); };
  }
  function logout() { syncNow(); localStorage.removeItem(TOKEN_KEY); login(); }

  // ---------- helpers ----------
  const subjects = () => window.SUBJECTS || [];
  const allUnits = (s) => s.chapters.flatMap(c => c.units);
  // the test account (for checking lessons) sees every lesson open
  const preview = () => (CFG.previewUsers || ['test']).includes(localStorage.getItem('study-user-v1'));
  // ---------- math and chemistry first ----------
  // After 2 lessons in other subjects, those subjects rest until she passes 3 math and 3 chemistry lessons.
  // Worked out from when each lesson was first passed, so phone and laptop always agree.
  const FOCUS = { start: Date.UTC(2026, 11, 25, 16, 0), other: 2, need: 3, math: ['math9', 'math10'], chem: ['chem10'] };
  const groupOf = (sid) => FOCUS.math.includes(sid) ? 'math' : FOCUS.chem.includes(sid) ? 'chem' : 'other';
  const firstPass = (x) => { if (!x || !x.passed) return null; const t = (x.tests || []).find(t => t.score >= PASS); return t ? t.at : null; };
  const subjWord = (s) => s.title.split(' صنف')[0];
  function focus() {
    const ev = [], left = { math: 0, chem: 0 };
    for (const s of subjects()) for (const u of allUnits(s)) {
      const g = groupOf(s.id), t = firstPass(P.units[u.id]);
      if (t == null && g !== 'other') left[g]++;
      if (t != null && t >= FOCUS.start) ev.push({ t, g });
    }
    ev.sort((a, b) => a.t - b.t);
    const met = (c, g) => c[g] >= FOCUS.need || left[g] === 0;
    let c = { other: 0, math: 0, chem: 0 }, cycles = 0;
    for (const e of ev) {
      c[e.g]++;
      if (c.other >= FOCUS.other && met(c, 'math') && met(c, 'chem')) { c = { other: 0, math: 0, chem: 0 }; cycles++; }
    }
    const locked = c.other >= FOCUS.other && !preview();
    return { c, locked, cycles, mathLeft: left.math === 0 ? 0 : Math.max(0, FOCUS.need - c.math), chemLeft: left.chem === 0 ? 0 : Math.max(0, FOCUS.need - c.chem) };
  }
  const leftText = (f) => [f.mathLeft ? `${fa(f.mathLeft)} درس ریاضی` : '', f.chemLeft ? `${fa(f.chemLeft)} درس کیمیا` : ''].filter(Boolean).join(' و ');
  const restingNames = (sep = ' و ') => subjects().filter(s => groupOf(s.id) === 'other').map(subjWord).join(sep);
  const isResting = (s) => groupOf(s.id) === 'other' && focus().locked;
  function focusCard(f) {
    const pill = (label, v, max, color) => `<div class="fpill"><div class="row between"><span>${label}</span><b>${fa(Math.min(v, max))} از ${fa(max)}</b></div>
      <div class="bar"><b style="width:${Math.min(100, v / max * 100)}%;background:${color}"></b></div></div>`;
    const mathC = FOCUS.need - f.mathLeft, chemC = FOCUS.need - f.chemLeft;
    if (f.locked) return `<div class="card focus on"><div class="row"><span class="emo">🎯</span><span class="grow"><b>حالا نوبت ریاضی و کیمیا است</b>
      <small>دو درس از ${esc(restingNames(' یا '))} را تمام کردی، آفرین! بعد از ${fa(FOCUS.need)} درس ریاضی و ${fa(FOCUS.need)} درس کیمیا، ${esc(restingNames())} دوباره باز می‌شوند.</small></span></div>
      <div class="fpills">${pill('🔢 ریاضی', mathC, FOCUS.need, '#2563eb')}${pill('🧪 کیمیا', chemC, FOCUS.need, '#7c3aed')}</div></div>`;
    return `<div class="card focus"><div class="row"><span class="emo">🎯</span><span class="grow"><b>برنامهٔ درس</b>
      <small>بعد از هر ${fa(FOCUS.other)} درس از ${esc(restingNames(' یا '))}، ${fa(FOCUS.need)} درس ریاضی و ${fa(FOCUS.need)} درس کیمیا می‌خوانی. درس‌های ریاضی و کیمیا را می‌توانی پیش‌تر هم بخوانی.</small></span></div>
      <div class="fpills">${pill('📜 مضمون‌های دیگر', f.c.other, FOCUS.other, '#c2410c')}${pill('🔢 ریاضی', mathC, FOCUS.need, '#2563eb')}${pill('🧪 کیمیا', chemC, FOCUS.need, '#7c3aed')}</div></div>`;
  }
  function resting(s) {
    setCtx(s, null, 'resting');
    const f = focus();
    app().innerHTML = `<button class="back" id="bk">› خانه</button>
      <section class="card center"><div class="big">${s.emoji}</div><h1>${esc(subjWord(s))} کمی استراحت می‌کند</h1>
      <p>تو دو درس از ${esc(restingNames(' یا '))} را خوب تمام کردی. حالا وقت ریاضی و کیمیا است، چون این دو مضمون به تمرین بیشتر ضرورت دارند.</p>
      <p class="muted">${leftText(f)} دیگر مانده، بعد از آن ${esc(subjWord(s))} دوباره باز می‌شود.</p></section>
      ${focusCard(f)}
      <div class="subjects">${subjects().filter(x => groupOf(x.id) !== 'other' && allUnits(x).some(u => !U(u.id).passed)).map(x =>
        `<button class="subject" data-s="${x.id}" style="--c:${x.color}"><span class="emo">${x.emoji}</span><span class="grow"><b>${esc(x.title)}</b></span><span class="chev">‹</span></button>`).join('')}</div>`;
    $('#bk').onclick = home;
    document.querySelectorAll('.subject[data-s]').forEach(b => b.onclick = () => subject(b.dataset.s));
  }

  const unitState = (s, u) => {
    const list = allUnits(s), i = list.indexOf(u);
    if (U(u.id).passed) return 'done';
    if (preview()) return 'open';
    if (i === 0 || U(list[i - 1].id).passed) return 'open';
    return 'locked';
  };
  function streak() {
    let n = 0; const d = new Date();
    if (!(P.days[today()] && P.days[today()].answered)) d.setDate(d.getDate() - 1);
    for (;;) {
      const k = d.toLocaleDateString('en-CA');
      if (P.days[k] && P.days[k].answered) { n++; d.setDate(d.getDate() - 1); } else break;
    }
    return n;
  }
  const PRAISE = ['آفرین! 🌟', 'عالی! 👏', 'درست است! 🎉', 'خیلی خوب! 💪', 'آفرین! ⭐'];
  const TRY = ['مهم نیست، از اشتباه یاد می‌گیریم. 🙂', 'نزدیک بودی! توضیح را بخوان. 💡', 'دوباره کوشش کن، تو می‌توانی! 💪'];
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];

  function confetti() {
    const box = document.createElement('div'); box.className = 'confetti';
    for (let i = 0; i < 40; i++) {
      const s = document.createElement('i');
      s.style.left = Math.random() * 100 + '%'; s.style.animationDelay = Math.random() * 0.6 + 's';
      s.style.background = ['#ffb703', '#4f7cff', '#22c55e', '#ef476f', '#a855f7'][i % 5];
      box.appendChild(s);
    }
    document.body.appendChild(box); setTimeout(() => box.remove(), 2500);
  }

  // ---------- screens ----------
  function welcome() {
    showMenuButton(false);
    app().innerHTML = `
      <section class="card center welcome">
        <div class="big">📚</div>
        <h1>سلام! خوش آمدی</h1>
        <p>این‌جا هر روز کمی درس می‌خوانیم، تمرین می‌کنیم و ستاره جمع می‌کنیم.</p>
        <label>اسمت چیست؟<input id="nm" maxlength="30" autocomplete="off"></label>
        <button class="btn primary" id="go">شروع کنیم</button>
      </section>`;
    $('#go').onclick = () => {
      const v = $('#nm').value.trim(); if (!v) { $('#nm').focus(); return; }
      P.name = v; save(); home();
    };
  }

  function ringSvg(v, max, color, label) {
    const r = 22, c = 2 * Math.PI * r, f = max ? Math.min(1, v / max) : 0;
    return `<svg class="ring" width="56" height="56" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="${r}" fill="none" stroke="var(--soft)" stroke-width="6"/>
      <circle cx="28" cy="28" r="${r}" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 28 28)"/>
      <text x="28" y="35" text-anchor="middle" font-size="20">${label}</text></svg>`;
  }
  function renderTodayBar(el) {
    const min = Math.floor(D().sec / 60), pct = Math.min(100, Math.round(min / DAY_GOAL_MIN * 100));
    el.innerHTML = `<div class="row between"><span>درس امروز</span><span>${fa(min)} از ${fa(DAY_GOAL_MIN)} دقیقه</span></div>
      <div class="bar"><b style="width:${pct}%"></b></div>`;
  }

  function home() {
    if (online() && !token()) return login();
    if (!P.name) return welcome();
    showMenuButton(true);
    setCtx(null, null, 'home');
    const st = streak(), f = focus();
    const order = { math: 0, chem: 1, other: 2 };
    const subs = subjects().slice().sort((a, b) => order[groupOf(a.id)] - order[groupOf(b.id)]).map(s => {
      const list = allUnits(s), done = list.filter(u => U(u.id).passed).length, rest = f.locked && groupOf(s.id) === 'other';
      return `<button class="subject ${rest ? 'resting' : ''}" data-s="${s.id}" style="--c:${s.color}">
        ${ringSvg(done, list.length, s.color, s.emoji)}
        <span class="grow"><b>${esc(s.title)}</b><small>${rest ? '⏸️ بعد از ریاضی و کیمیا باز می‌شود' : `${fa(done)} از ${fa(list.length)} درس تمام شد`}</small>
        <span class="bar sm"><b style="width:${list.length ? done / list.length * 100 : 0}%"></b></span></span>
        <span class="chev">‹</span></button>`;
    }).join('');
    const soon = (window.COMING_SOON || []).map(s =>
      `<div class="subject soon"><span class="emo">${s.emoji}</span><span class="grow"><b>${esc(s.title)}</b><small>به زودی</small></span></div>`).join('');
    app().innerHTML = `
      <section class="hello">
        <h1>سلام ${esc(P.name)}! 👋</h1><p>امروز هم یک قدم جلو برویم.</p>
        <div class="stats">
          <div class="stat"><span>🔥</span><b>${fa(st)}</b><small>روز پشت سر هم</small></div>
          <div class="stat"><span>⭐</span><b>${fa(P.stars)}</b><small>ستاره</small></div>
          <div class="stat"><span>✅</span><b>${fa(Object.values(P.units).filter(u => u.passed).length)}</b><small>درس تمام شده</small></div>
        </div>
      </section>
      <div class="card" id="todaybar"></div>
      ${focusCard(f)}
      <h2>مضمون‌ها</h2>
      <div class="subjects">${subs}${soon}</div>
      ${dueNow().length ? `<button class="btn primary wide" id="rev">🔁 مرور امروز (${fa(Math.min(10, dueNow().length))} سؤال)</button>`
        : P.mistakes.length ? `<p class="center small muted">🔁 ${fa(P.mistakes.length)} سؤال برای مرور در روزهای بعد آماده است.</p>` : ''}`;
    renderTodayBar($('#todaybar'));
    if (preview()) app().insertAdjacentHTML('afterbegin', '<p class="small center" style="background:#fef3c7;color:#92400e;border-radius:10px;padding:6px">Test account: every lesson is open.</p>');
    app().insertAdjacentHTML('beforeend', `<p class="center small muted">${online() ? (P.lastSync ? 'آخرین ذخیره در انترنت: ' + new Date(P.lastSync).toLocaleString('fa-AF') : 'هنوز در انترنت ذخیره نشده') : ''}${online() ? ' · <button class="back" id="out">خروج</button>' : ''}</p>`);
    const out = $('#out'); if (out) out.onclick = logout;
    document.querySelectorAll('.subject[data-s]').forEach(b => b.onclick = () => subject(b.dataset.s));
    const rv = $('#rev'); if (rv) rv.onclick = review;
  }

  function subject(sid) {
    const s = subjects().find(x => x.id === sid);
    if (isResting(s)) return resting(s);
    setCtx(s, null, 'list');
    const html = s.chapters.map(c => `<h2>${esc(c.title)}</h2><div class="units">` + c.units.map((u, i) => {
      const stt = unitState(s, u), x = U(u.id);
      const badge = stt === 'done' ? `<span class="badge good">✓ ${fa(Math.round(x.best * 100))}٪</span>`
        : stt === 'open' ? `<span class="badge">باز</span>` : `<span class="badge off">🔒</span>`;
      return `<button class="unit ${stt}" data-u="${u.id}" ${stt === 'locked' ? 'disabled' : ''}>
        <span class="emo">${u.emoji}</span><span class="grow"><small>درس ${fa(i + 1)}</small><b>${esc(u.title)}</b></span>${badge}</button>`;
    }).join('') + '</div>').join('');
    app().innerHTML = `<button class="back" id="bk">› برگشت</button><h1>${s.emoji} ${esc(s.title)}</h1>${html}
      <p class="muted small">هر درس بعد از گرفتن ${fa(60)}٪ در امتحان آن باز می‌شود.</p>`;
    $('#bk').onclick = home;
    document.querySelectorAll('.unit[data-u]').forEach(b => b.onclick = () => unit(s, allUnits(s).find(u => u.id === b.dataset.u)));
  }

  function unit(s, u) {
    if (isResting(s)) return resting(s);
    setCtx(s, u, 'unit');
    const x = U(u.id);
    const step = (n, title, desc, state, id) => `<button class="step ${state}" id="${id}" ${state === 'locked' ? 'disabled' : ''}>
      <span class="num">${state === 'done' ? '✓' : fa(n)}</span><span class="grow"><b>${title}</b><small>${desc}</small></span></button>`;
    const hasRead = !!(u.reading && u.reading.length);
    const rState = x.read ? 'done' : 'open';
    const pv = preview();
    const cState = hasRead && !x.read && !pv ? 'locked' : x.lesson ? 'done' : 'open';
    const pState = !x.lesson && !pv ? 'locked' : x.practiced ? 'done' : 'open';
    const tState = !x.practiced && !pv ? 'locked' : x.passed ? 'done' : 'open';
    const n0 = hasRead ? 1 : 0;
    app().innerHTML = `<button class="back" id="bk">› برگشت</button>
      <div class="hero" style="--c:${s.color}"><span class="emo">${u.emoji}</span><h1>${esc(u.title)}</h1>${u.pages ? `<p class="small" style="margin:0;opacity:.85">${u.pages}</p>` : ''}</div>
      <div class="steps">
        ${hasRead ? step(1, 'خواندن', 'متن کامل درس با چند سؤال کوتاه', rState, 'st0') : ''}
        ${step(1 + n0, hasRead ? 'کارت‌های مرور' : 'درس', `${fa(u.lesson.length)} کارت ${hasRead ? 'برای مرور نکته‌های مهم' : 'کوتاه با مثال'}`, cState, 'st1')}
        ${step(2 + n0, 'تمرین', x.practiced ? `تمام شد (${fa(x.pRight)} از ${fa(x.pDone)} درست)` : `${fa(PRACTICE_GOAL)} جواب درست بده`, pState, 'st2')}
        ${step(3 + n0, 'امتحان', x.best != null ? `بهترین نمره: ${fa(Math.round(x.best * 100))}٪` : `${fa(TEST_LEN)} سؤال، ${fa(60)}٪ برای قبولی`, tState, 'st3')}
      </div>
      ${x.lesson ? '<button class="btn ghost wide" id="more">تمرین بیشتر</button>' : ''}
      <button class="btn ghost wide" id="unote">📝 ${NOTES()['unit-' + u.id] ? 'یادداشت من برای این درس' : 'یادداشت برای این درس'}</button>`;
    $('#bk').onclick = () => subject(s.id);
    if (hasRead) $('#st0').onclick = () => reading(s, u);
    if (cState !== 'locked') $('#st1').onclick = () => lesson(s, u, 0);
    if (pState !== 'locked') $('#st2').onclick = () => practice(s, u);
    if (tState !== 'locked') $('#st3').onclick = () => test(s, u);
    const m = $('#more'); if (m) m.onclick = () => practice(s, u, true);
    $('#unote').onclick = () => noteEditor('unit-' + u.id, u.title, () => unit(s, u));
  }

  // full reading with short check questions inside it
  function reading(s, u) {
    setCtx(s, u, 'read');
    const x = U(u.id);
    let checks = 0;
    const body = u.reading.map((b, i) => {
      if (b.check) { checks++;
        const q = b.check;
        return `<div class="card check" data-i="${i}"><p class="small muted">✋ یک سؤال کوتاه</p><p class="qt">${q.q}</p>
          ${q.options.map(o => `<button class="opt" data-a="${esc(o)}">${o}</button>`).join('')}<div class="fb2"></div></div>`;
      }
      return `<section class="read">${b.h ? `<h2>${b.h}</h2>` : ''}${b.fig || ''}${b.t}</section>`;
    }).join('');
    app().innerHTML = `<button class="back" id="bk">› ${esc(u.title)}</button>
      <article class="card reading"><p class="small muted">📖 این متن را آرام و با دقت بخوان. هر جا لازم شد، دوباره بخوان.</p>${body}</article>
      <button class="btn primary wide" id="done" ${checks && !x.read && !preview() ? 'disabled' : ''}>خواندم! برو به کارت‌های مرور</button>
      <p class="small muted center" id="left">${checks && !x.read ? `برای ادامه، به ${fa(checks)} سؤال کوتاه جواب بده.` : ''}</p>`;
    $('#bk').onclick = () => unit(s, u);
    let answered = 0;
    document.querySelectorAll('.check').forEach(box => {
      const q = u.reading[+box.dataset.i].check;
      box.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        const ok = b.dataset.a === String(q.answer);
        box.querySelectorAll('.opt').forEach(o => { o.disabled = true; if (o.dataset.a === String(q.answer)) o.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        box.querySelector('.fb2').innerHTML = `<div class="fb ${ok ? 'good' : 'bad'}"><b>${ok ? rnd(PRAISE) : rnd(TRY)}</b><p class="muted">${q.explain}</p></div>`;
        if (ok) P.stars++; D().answered++; if (ok) D().right++; save();
        answered++;
        if (answered >= checks) { $('#done').disabled = false; $('#left').textContent = ''; }
      });
    });
    $('#done').onclick = () => { x.read = true; save(); lesson(s, u, 0); };
  }

  function lesson(s, u, i) {
    setCtx(s, u, 'cards');
    const c = u.lesson[i], last = i === u.lesson.length - 1;
    app().innerHTML = `<button class="back" id="bk">› ${esc(u.title)}</button>
      <div class="dots">${u.lesson.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>
      <article class="card lesson ${c.ex ? 'ex' : ''}">
        <h2>${c.ex ? '✏️ ' : ''}${c.h}</h2>${c.fig || ''}<p>${c.t}</p>${c.eg ? `<div class="cardeg"><b>✏️ مثال ساده</b><br>${c.eg}</div>` : ''}
      </article>
      <div class="row nav">
        <button class="btn ghost" id="prev" ${i === 0 ? 'disabled' : ''}>قبلی</button>
        <button class="btn primary" id="next">${last ? 'فهمیدم! برو به تمرین' : 'بعدی'}</button>
      </div>`;
    $('#bk').onclick = () => unit(s, u);
    $('#prev').onclick = () => lesson(s, u, i - 1);
    $('#next').onclick = () => {
      if (!last) return lesson(s, u, i + 1);
      U(u.id).lesson = true; save(); practice(s, u);
    };
  }

  // one question on screen; calls done(correct, q) after she answers and taps continue
  // step-by-step hints: the rule behind the question first (answer hidden), then remove wrong choices one at a time
  const DAY = 864e5;
  function hintSteps(q) {
    if (Array.isArray(q.hints) && q.hints.length) return q.hints.map(h => ({ text: h }));
    const steps = [];
    const ans = String(q.answer).replace(/[\u2066\u2069]/g, '');
    const plain = String(q.explain || '').replace(/<[^>]+>/g, '').replace(/[\u2066\u2069]/g, '');
    let masked = plain;
    if (ans) masked = masked.split(ans).join('؟');
    if (q.type === 'num' && ans) masked = masked.replace(new RegExp('(^|[^\\d.])' + ans.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&') + '(?![\\d.])', 'g'), '$1؟');
    const core = masked.replace(/[؟.!،\s]/g, '');
    const useful = core.length >= 14 && !/^(درست است|جواب)/.test(masked.trim()) && (!masked.includes('؟') || core.length >= 18 || /[=←×÷+]/.test(masked));
    // for choice questions the explanation often says the answer in other words, so only use it when it shows a method
    if (useful && (q.type === 'num' || /[=←×÷]|ترتیب/.test(masked))) steps.push({ text: masked });
    if (q.type === 'mc' && q.options.length >= 3) {
      const wrong = q.options.filter(o => o !== String(q.answer));
      const drop = Math.min(wrong.length - 1, q.options.length >= 4 ? 2 : 1);
      for (let i = 0; i < drop; i++) steps.push({ remove: wrong[i] });
    }
    return steps;
  }

  function ask(q, header, onAnswer, onNext, showFeedback = true, allowHint = false) {
    const steps = allowHint ? hintSteps(q) : [];
    let used = 0;
    app().innerHTML = `${header}
      <article class="card q">
        ${q.fig || ''}<p class="qt">${q.q}</p>
        <div id="ans">${q.type === 'mc'
          ? q.options.map((o, k) => `<button class="opt" data-k="${k}">${o}</button>`).join('')
          : `<div class="row"><input id="num" inputmode="decimal" placeholder="جواب" autocomplete="off"><button class="negbtn" id="neg" type="button" aria-label="منفی">±</button><span class="unitlbl">${q.unit === 'cm' ? 'سانتی‌متر' : q.unit || ''}</span></div>
             <button class="btn primary wide" id="chk">بررسی</button>`}</div>
        <div id="hints"></div>
        ${steps.length ? `<button class="btn ghost wide" id="hint">💡 راهنمایی</button>` : ''}
        <div id="fb"></div>
      </article>`;
    const hb = $('#hint');
    if (hb) hb.onclick = () => {
      const st = steps[used++];
      if (st.text) $('#hints').insertAdjacentHTML('beforeend', `<div class="hintbox">💡 ${esc(st.text)}</div>`);
      if (st.remove) {
        document.querySelectorAll('.opt').forEach(b => { if (b.textContent === st.remove) { b.disabled = true; b.classList.add('gone'); } });
        $('#hints').insertAdjacentHTML('beforeend', `<div class="hintbox">💡 یک جواب غلط را برداشتم.</div>`);
      }
      if (used >= steps.length) hb.remove(); else hb.textContent = `💡 راهنمایی بیشتر (${fa(steps.length - used)})`;
    };
    const finish = (ok, given) => {
      const h = $('#hint'); if (h) h.remove();
      onAnswer(ok, given, used > 0);
      document.querySelectorAll('.opt').forEach(b => {
        b.disabled = true;
        if (showFeedback && b.textContent === String(q.answer)) b.classList.add('right');
      });
      if (q.type === 'mc' && !ok && showFeedback) document.querySelectorAll('.opt').forEach(b => { if (b.textContent === given) b.classList.add('wrong'); });
      const inp = $('#num'); if (inp) { inp.disabled = true; const c = $('#chk'); if (c) c.remove(); const n = $('#neg'); if (n) n.disabled = true; }
      $('#fb').innerHTML = (showFeedback
        ? `<div class="fb ${ok ? 'good' : 'bad'}"><b>${ok ? rnd(PRAISE) : rnd(TRY)}</b>
            ${ok ? '' : `<p>جواب درست: <b>${q.answer}</b></p>`}<p class="muted">${q.explain}</p></div>`
        : '') + `<button class="btn primary wide" id="nx">ادامه</button>`;
      $('#nx').onclick = onNext; $('#nx').focus();
    };
    if (q.type === 'mc') document.querySelectorAll('.opt').forEach(b => b.onclick = () => { if (!b.disabled) finish(b.textContent === String(q.answer), b.textContent); });
    else {
      const go = () => {
        const raw = $('#num').value.trim().replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/−/g, '-').replace(/[٫,]/g, '.');
        if (raw === '' || isNaN(Number(raw))) { $('#num').focus(); return; }
        finish(Math.abs(Number(raw) - Number(q.answer)) <= (q.tol || 0.01), raw);
      };
      $('#chk').onclick = go; $('#num').onkeydown = (e) => { if (e.key === 'Enter') go(); };
      $('#neg').onclick = () => { const i = $('#num'); if (i.disabled) return; const v = i.value.trim(); i.value = /^[-−]/.test(v) ? v.replace(/^[-−]/, '') : '−' + v; i.focus(); };
      $('#num').focus();
    }
  }

  // a fresh question that hasn't been shown in this round
  function fresh(u, seenSet) {
    let q;
    for (let i = 0; i < 60; i++) { q = u.gen(); const k = q.q + '|' + (q.fig || ''); if (!seenSet.has(k)) { seenSet.add(k); return q; } }
    return q;
  }
  // smart review: a missed question (or one that needed a hint) comes back on later days.
  // Right in review -> it waits longer (1, 3, 7, 14 days); after that it is learned and leaves the list.
  const GAPS = [1, 3, 7, 14];
  const dayStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const dueAt = (m) => m.due || dayStart((m.at || Date.now()) + DAY);
  const dueNow = () => P.mistakes.filter(m => m.qobj && dueAt(m) <= Date.now());
  const keyOf = (q) => q.q + '|' + (q.fig || '');
  function queueReview(u, q, given) {
    const k = keyOf(q);
    P.mistakes = P.mistakes.filter(m => !m.qobj || keyOf(m.qobj) !== k);
    P.mistakes.unshift({ unit: u.id, q: q.q, answer: String(q.answer), given: String(given), at: Date.now(), qobj: q, box: 0, due: dayStart(Date.now() + DAY) });
    P.mistakes = P.mistakes.slice(0, 80);
  }
  function record(u, ok, q, given, hinted) {
    const d = D(); d.answered++; if (ok) { d.right++; if (!hinted) P.stars++; }
    if (!ok || hinted) queueReview(u, q, ok ? 'با راهنمایی' : given);
  }

  function practice(s, u, extra) {
    setCtx(s, u, 'practice');
    const x = U(u.id); let right = 0, seen = 0; const shown = new Set();
    const next = () => {
      if (right >= PRACTICE_GOAL) {
        if (!x.practiced) { x.practiced = true; save(); }
        confetti();
        app().innerHTML = `<section class="card center"><div class="big">🎉</div><h1>تمرین تمام شد!</h1>
          <p>${fa(right)} جواب درست از ${fa(seen)} سؤال.</p><p>حالا آماده امتحان هستی.</p>
          <button class="btn primary wide" id="t">برو به امتحان</button><button class="btn ghost wide" id="b">بعداً</button></section>`;
        $('#t').onclick = () => test(s, u); $('#b').onclick = () => unit(s, u);
        return;
      }
      const q = fresh(u, shown); seen++;
      const header = `<button class="back" id="bk">› ${esc(u.title)}</button>
        <div class="row between"><b>تمرین${extra ? ' بیشتر' : ''}</b><span>✅ ${fa(right)} / ${fa(PRACTICE_GOAL)}</span></div>
        <div class="bar"><b style="width:${right / PRACTICE_GOAL * 100}%"></b></div>`;
      ask(q, header, (ok, given, hinted) => {
        x.pDone++; if (ok) { x.pRight++; right++; } record(u, ok, q, given, hinted); save();
      }, next, true, true);
      $('#bk').onclick = () => unit(s, u);
    };
    next();
  }

  function test(s, u) {
    setCtx(s, u, 'test');
    const x = U(u.id); const shownT = new Set(); const qs = Array.from({ length: TEST_LEN }, () => fresh(u, shownT));
    let i = 0, right = 0; const wrongs = [];
    const next = () => {
      if (i >= qs.length) return result();
      const q = qs[i];
      const header = `<button class="back" id="bk">› ${esc(u.title)}</button>
        <div class="row between"><b>امتحان</b><span>سؤال ${fa(i + 1)} از ${fa(qs.length)}</span></div>
        <div class="bar"><b style="width:${i / qs.length * 100}%"></b></div>`;
      ask(q, header, (ok, given) => { if (ok) right++; else wrongs.push(q); record(u, ok, q, given); save(); }, () => { i++; next(); }, true);
      $('#bk').onclick = () => unit(s, u);
    };
    const result = () => {
      const before = focus();
      const score = right / qs.length, pass = score >= PASS;
      x.tests.push({ at: Date.now(), score }); x.best = Math.max(x.best || 0, score);
      const wasPassed = x.passed; if (pass) x.passed = true;
      if (pass) P.stars += 5; save();
      if (pass) confetti();
      const list = allUnits(s), after = focus();
      const nowResting = pass && !wasPassed && after.locked && !before.locked;
      const reopened = pass && !wasPassed && before.locked && !after.locked;
      const nextU = after.locked && groupOf(s.id) === 'other' ? null : list[list.indexOf(u) + 1];
      const focusMsg = nowResting ? `<div class="card focus on"><b>🎯 حالا نوبت ریاضی و کیمیا است</b><p class="small">${fa(FOCUS.need)} درس ریاضی و ${fa(FOCUS.need)} درس کیمیا تمام کن تا ${esc(restingNames())} دوباره باز شوند. تو می‌توانی! 💪</p></div>`
        : reopened ? `<div class="card focus"><b>🎉 آفرین! ${esc(restingNames())} دوباره باز شد</b><p class="small">ریاضی و کیمیا را خوب پیش بردی.</p></div>`
        : after.locked && !wasPassed && pass ? `<p class="small muted">${leftText(after)} مانده تا ${esc(restingNames())} باز شوند.</p>` : '';
      app().innerHTML = `<section class="card center">
        <div class="big">${pass ? '🏆' : '💪'}</div>
        <h1>${fa(Math.round(score * 100))}٪</h1>
        <p>${fa(right)} از ${fa(qs.length)} سؤال درست.</p>
        <p><b>${pass ? (wasPassed ? 'باز هم قبول شدی! آفرین.' : 'قبول شدی! ۵ ستاره جایزه گرفتی ⭐') : `برای قبولی ${fa(60)}٪ لازم است. درس را یک بار دیگر نگاه کن و دوباره امتحان بده.`}</b></p>
        ${pass && nextU && !wasPassed ? `<p>درس بعدی باز شد: <b>${esc(nextU.title)}</b></p>` : ''}
        ${focusMsg}
        ${pass && nextU ? `<button class="btn primary wide" id="nu">برو به درس بعدی</button>` : ''}
        ${!pass ? `<button class="btn primary wide" id="rl">دوباره درس را ببین</button><button class="btn ghost wide" id="rt">دوباره امتحان بده</button>` : ''}
        ${nowResting ? '<button class="btn primary wide" id="hm">برو به ریاضی و کیمیا</button>' : ''}
        <button class="btn ghost wide" id="bk2">برگشت</button></section>`;
      const hm = $('#hm'); if (hm) hm.onclick = home;
      const nu = $('#nu'); if (nu) nu.onclick = () => unit(s, nextU);
      const rl = $('#rl'); if (rl) rl.onclick = () => lesson(s, u, 0);
      const rt = $('#rt'); if (rt) rt.onclick = () => test(s, u);
      $('#bk2').onclick = () => (isResting(s) ? home() : subject(s.id));
    };
    next();
  }

  function review() {
    setCtx(null, null, 'review');
    const items = dueNow().slice(0, 10);
    if (!items.length) return home();
    let i = 0, right = 0;
    const next = () => {
      if (i >= items.length) {
        app().innerHTML = `<section class="card center"><div class="big">🔁</div><h1>مرور تمام شد</h1>
          <p>${fa(right)} از ${fa(items.length)} را این بار درست جواب دادی.</p><button class="btn primary wide" id="h">خانه</button></section>`;
        $('#h').onclick = home; return;
      }
      const m = items[i], q = Object.assign({}, m.qobj);
      if (q.type === 'mc') q.options = q.options.slice().sort(() => Math.random() - 0.5);
      ask(q, `<button class="back" id="bk">› خانه</button><div class="row between"><b>مرور امروز</b><span>${fa(i + 1)} / ${fa(items.length)}</span></div>
        <p class="small muted">این سؤال‌ها را قبلاً غلط جواب داده بودی. هر بار که درست بگویی، دیرتر برمی‌گردد تا خوب یادت بماند.</p>`,
        (ok, given, hinted) => {
          if (ok && !hinted) {
            right++; P.stars++;
            m.box = (m.box || 0) + 1;
            if (m.box >= GAPS.length) P.mistakes = P.mistakes.filter(x => x !== m);
            else m.due = dayStart(Date.now() + GAPS[m.box] * DAY);
          } else { m.box = 0; m.due = dayStart(Date.now() + DAY); m.given = ok ? 'با راهنمایی' : String(given); }
          D().answered++; if (ok) D().right++; save();
        }, () => { i++; next(); }, true, true);
      $('#bk').onclick = home;
    };
    next();
  }


  // ================= menu: notes, encyclopedia, sketchbook =================
  function menu() {
    const old = $('#sheet'); if (old) { old.remove(); return; }
    const due = dueNow().length;
    const sh = document.createElement('div'); sh.id = 'sheet'; sh.className = 'sheet';
    sh.innerHTML = `<div class="sheetbox">
      <div class="row between"><b>☰ فهرست</b><button class="back" id="shx">✕</button></div>
      <button class="mi" data-go="home">🏠 خانه</button>
      <button class="mi" data-go="review">🔁 مرور امروز${due ? ` (${fa(Math.min(10, due))})` : ''}</button>
      <button class="mi" data-go="notes">📝 یادداشت‌های من</button>
      <button class="mi" data-go="ency">📚 دانشنامه</button>
      <button class="mi" data-go="sketch">🎨 دفتر نقاشی</button>
    </div>`;
    document.body.appendChild(sh);
    const close = () => sh.remove();
    sh.onclick = (e) => { if (e.target === sh) close(); };
    $('#shx').onclick = close;
    sh.querySelectorAll('.mi').forEach(b => b.onclick = () => {
      close(); const g = b.dataset.go;
      if (g === 'home') home(); else if (g === 'review') (dueNow().length ? review() : home());
      else if (g === 'notes') notes(); else if (g === 'ency') ency(); else if (g === 'sketch') sketch();
      scrollTo(0, 0);
    });
  }
  function showMenuButton(on) {
    let b = $('#menubtn');
    if (!b) { b = document.createElement('button'); b.id = 'menubtn'; b.className = 'menubtn'; b.setAttribute('aria-label', 'فهرست'); b.textContent = '☰'; b.onclick = menu; document.body.appendChild(b); }
    b.hidden = !on;
  }

  // ---------- notes ----------
  const NOTES = () => (P.notes = P.notes || {});
  const unitById = (id) => { for (const s of subjects()) for (const u of allUnits(s)) if (u.id === id) return [s, u]; return [null, null]; };
  function noteEditor(key, title, back) {
    const n = NOTES()[key] || { t: '' };
    app().innerHTML = `<button class="back" id="bk">› برگشت</button>
      <h1>📝 ${esc(title)}</h1>
      <textarea id="nt" class="notebox" placeholder="هر چه می‌خواهی یادت بماند این‌جا بنویس...">${esc(n.t || '')}</textarea>
      <p class="small muted" id="ns">خودکار ذخیره می‌شود.</p>
      ${n.t ? '<button class="btn ghost wide" id="ndel">پاک کردن این یادداشت</button>' : ''}`;
    let tm = null;
    const saveNote = () => { const t = $('#nt').value; if (t.trim()) NOTES()[key] = { t, u: Date.now(), title }; else delete NOTES()[key]; save(); $('#ns').textContent = 'ذخیره شد ✓'; };
    $('#nt').oninput = () => { $('#ns').textContent = '...'; clearTimeout(tm); tm = setTimeout(saveNote, 600); };
    $('#bk').onclick = () => { clearTimeout(tm); saveNote(); back(); };
    const d = $('#ndel'); if (d) d.onclick = () => { if (!confirmDel()) return; delete NOTES()[key]; save(); back(); };
  }
  function confirmDel() { return window.confirm ? window.confirm('این یادداشت پاک شود؟') : true; }
  function notes() {
    setCtx(null, null, 'notes');
    const list = Object.entries(NOTES()).sort((a, b) => (b[1].u || 0) - (a[1].u || 0));
    app().innerHTML = `<button class="back" id="bk">› خانه</button><h1>📝 یادداشت‌های من</h1>
      <p class="muted small">برای هر درس یادداشت بنویس، یا یک یادداشت آزاد. یادداشت‌ها در گوشی‌ات ذخیره می‌شوند و با انترنت به لپ‌تاپ هم می‌روند.</p>
      <button class="btn primary wide" id="nnew">+ یادداشت تازه</button>
      <div class="list">${list.map(([k, n]) => `<button class="notecard" data-k="${esc(k)}"><b>${esc(n.title || 'یادداشت')}</b>
        <small>${esc(String(n.t).slice(0, 90))}${String(n.t).length > 90 ? '…' : ''}</small></button>`).join('') || '<p class="muted center">هنوز یادداشتی نداری.</p>'}</div>`;
    $('#bk').onclick = home;
    $('#nnew').onclick = () => noteEditor('free-' + Date.now(), 'یادداشت آزاد', notes);
    document.querySelectorAll('.notecard').forEach(b => b.onclick = () => noteEditor(b.dataset.k, NOTES()[b.dataset.k].title || 'یادداشت', notes));
  }

  // ---------- encyclopedia ----------
  const norm = (s) => String(s).replace(/<[^>]+>/g, ' ').replace(/[\u064B-\u065F\u0670\u200c\u2066\u2069]/g, '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه').replace(/[أإآ]/g, 'ا').toLowerCase();
  let ENC = null;
  function encIndex() {
    if (ENC) return ENC;
    ENC = [];
    for (const s of subjects()) for (const u of allUnits(s)) {
      let last = u.title;
      (u.reading || []).forEach((b, i) => {
        if (b.check) return;
        if (b.h) last = b.h;
        ENC.push({ s, u, i, h: b.h || last, html: (b.fig || '') + b.t, text: norm((b.h || last) + ' ' + b.t + ' ' + u.title + ' ' + s.title) });
      });
      if (!(u.reading || []).length) (u.lesson || []).forEach((c, i) => ENC.push({ s, u, i, h: c.h, html: (c.fig || '') + `<p>${c.t}</p>`, text: norm(c.h + ' ' + c.t + ' ' + u.title) }));
      ((window.DEEP || {})[u.id] || []).forEach((d, i) => ENC.push({ s, u, i, deep: true, h: d.h, html: d.t, text: norm(d.h + ' ' + d.t + ' ' + u.title + ' ثبوت عمیق') }));
    }
    return ENC;
  }
  function ency(qInit = '') {
    setCtx(null, null, 'ency');
    app().innerHTML = `<button class="back" id="bk">› خانه</button><h1>📚 دانشنامه</h1>
      <p class="muted small">هر موضوعی را جستجو کن: مثلاً «وتر»، «ایزوتوپ»، «پولینوم» یا «سکندر».</p>
      <input id="es" class="search" placeholder="جستجو..." value="${esc(qInit)}" autocomplete="off">
      <div id="er"></div>`;
    $('#bk').onclick = home;
    const run = () => {
      const q = norm($('#es').value.trim());
      const idx = encIndex();
      if (!q) {
        $('#er').innerHTML = subjects().map(s => `<h2>${s.emoji} ${esc(s.title)}</h2><div class="list">${allUnits(s).map(u =>
          `<button class="enc" data-u="${u.id}"><b>${u.emoji} ${esc(u.title)}</b><small>${fa(idx.filter(e => e.u === u && !e.deep).length)} موضوع${((window.DEEP || {})[u.id] || []).length ? ' · 🔬 عمیق‌تر' : ''}</small></button>`).join('')}</div>`).join('');
        document.querySelectorAll('.enc[data-u]').forEach(b => b.onclick = () => encUnit(b.dataset.u));
        return;
      }
      const words = q.split(/\s+/).filter(Boolean);
      const hits = idx.filter(e => words.every(w => e.text.includes(w)))
        .sort((a, b) => (norm(b.h).includes(words[0]) ? 1 : 0) - (norm(a.h).includes(words[0]) ? 1 : 0)).slice(0, 30);
      $('#er').innerHTML = hits.length ? `<div class="list">${hits.map((e, k) => `<button class="enc" data-k="${k}"><b>${e.deep ? '🔬 ' : ''}${esc(stripTags(e.h))}</b>
        <small>${e.s.emoji} ${esc(e.u.title)}</small></button>`).join('')}</div>` : '<p class="muted center">چیزی پیدا نشد. کلمهٔ دیگری امتحان کن.</p>';
      document.querySelectorAll('.enc[data-k]').forEach(b => b.onclick = () => encEntry(hits[+b.dataset.k], () => ency($('#es') ? $('#es').value : qInit)));
    };
    let tm = null; $('#es').oninput = () => { clearTimeout(tm); tm = setTimeout(run, 200); };
    run();
  }
  const stripTags = (s) => String(s).replace(/<[^>]+>/g, '');
  function encUnit(id) {
    const [s, u] = unitById(id); const idx = encIndex().filter(e => e.u === u);
    const main = idx.filter(e => !e.deep), deep = idx.filter(e => e.deep);
    app().innerHTML = `<button class="back" id="bk">› دانشنامه</button>
      <div class="hero" style="--c:${s.color}"><span class="emo">${u.emoji}</span><h1>${esc(u.title)}</h1></div>
      <article class="card reading">${main.map(e => `<section class="read">${e.h ? `<h2>${e.h}</h2>` : ''}${e.html}</section>`).join('')}</article>
      ${deep.length ? `<details class="card deep"><summary>🔬 عمیق‌تر: ثبوت‌ها و چرا درست است (اختیاری)</summary><div class="reading">${deep.map(e => `<section class="read"><h2>${e.h}</h2>${e.html}</section>`).join('')}</div></details>` : ''}
      <button class="btn ghost wide" id="note">📝 یادداشت برای این درس</button>`;
    $('#bk').onclick = () => ency();
    $('#note').onclick = () => noteEditor('unit-' + u.id, u.title, () => encUnit(id));
  }
  function encEntry(e, back) {
    const deep = (window.DEEP || {})[e.u.id] || [];
    app().innerHTML = `<button class="back" id="bk">› برگشت</button>
      <p class="small muted">${e.s.emoji} ${esc(e.s.title)} · ${esc(e.u.title)}</p>
      <article class="card reading"><section class="read"><h2>${e.h}</h2>${e.html}</section></article>
      ${!e.deep && deep.length ? `<details class="card deep"><summary>🔬 عمیق‌تر (اختیاری)</summary><div class="reading">${deep.map(d => `<section class="read"><h2>${d.h}</h2>${d.t}</section>`).join('')}</div></details>` : ''}
      <button class="btn ghost wide" id="all">همهٔ این درس را بخوان</button>`;
    $('#bk').onclick = back;
    $('#all').onclick = () => encUnit(e.u.id);
  }

  // ---------- sketchbook ----------
  const SKQ = 'study-sketch-queue-v1';
  const skQueue = () => { try { return JSON.parse(localStorage.getItem(SKQ) || '[]'); } catch (e) { return []; } };
  const todayPrompt = () => { const P2 = window.ART_PROMPTS || ['هر چه دوست داری بکش.']; const d = Math.floor(dayStart(Date.now()) / DAY); return P2[d % P2.length]; };
  function shrink(file) {
    return new Promise((res, rej) => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        const max = 900, k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        let q = 0.75, out = c.toDataURL('image/jpeg', q);
        while (out.length > 600000 && q > 0.35) { q -= 0.1; out = c.toDataURL('image/jpeg', q); }
        res(out);
      };
      img.onerror = rej; img.src = url;
    });
  }
  async function sendSketches() {
    if (!online() || !token() || !navigator.onLine) return;
    let q = skQueue(); if (!q.length) return;
    const left = [];
    for (const it of q) { try { const id = await rpc('study_sketch_add', { p_token: token(), p_image: it.img, p_prompt: it.prompt }); if (id == null) left.push(it); } catch (e) { left.push(it); } }
    localStorage.setItem(SKQ, JSON.stringify(left));
  }
  addEventListener('online', sendSketches);
  async function sketch() {
    setCtx(null, null, 'sketch');
    const prompt = todayPrompt();
    const lessons = window.ART_LESSONS || [];
    app().innerHTML = `<button class="back" id="bk">› خانه</button><h1>🎨 نمایشگاه من</h1>
      <p class="muted small">نقاشی‌های تو، با تاریخ هر کدام. فقط تو و برادرت آن‌ها را می‌بینید.</p>
      <div class="gallery big" id="gal"><p class="muted small">...</p></div>
      <div class="card prompt"><small>چالش امروز</small><p class="qt">${esc(prompt)}</p>
        <label class="btn primary wide filebtn">📷 نقاشی‌ام را به نمایشگاه اضافه کن<input type="file" id="skf" accept="image/*" hidden></label>
        <p class="small muted" id="skm">چالش را نخواستی؟ هر چه دیگر کشیدی هم می‌توانی اضافه کنی.</p></div>
      <details class="card art try"><summary>🌱 چیز تازه امتحان کن (اختیاری)</summary>
        <p class="small muted">چند فن که شاید بخواهی امتحان کنی. اگر دلت خواست بخوان.</p>
        ${lessons.map(l => `<details class="card art"><summary>${l.h}</summary><div class="reading">${l.t}${l.fig || ''}</div></details>`).join('')}
      </details>`;
    $('#bk').onclick = home;
    $('#skf').onchange = async (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      $('#skm').textContent = 'در حال آماده کردن عکس...';
      try {
        const img = await shrink(f);
        const q = skQueue(); q.push({ img, prompt, at: Date.now() }); localStorage.setItem(SKQ, JSON.stringify(q.slice(-6)));
        P.stars += 2; save();
        await sendSketches();
        $('#skm').textContent = skQueue().length ? 'ذخیره شد. وقتی انترنت وصل شود، فرستاده می‌شود. ⭐ ۲ ستاره گرفتی!' : 'فرستاده شد! ⭐ ۲ ستاره گرفتی!';
        gallery();
      } catch (err) { $('#skm').textContent = 'عکس باز نشد. یک عکس دیگر امتحان کن.'; }
    };
    gallery();
  }
  async function gallery() {
    const g = $('#gal'); if (!g) return;
    const local = skQueue().map(x => ({ image: x.img, prompt: x.prompt, at: x.at, pending: true }));
    let remote = [];
    if (online() && token() && navigator.onLine) { try { remote = await rpc('study_sketch_list', { p_token: token() }) || []; } catch (e) {} }
    const all = local.concat(remote);
    if (!$('#gal')) return;
    const day = (t) => { try { return new Date(t).toLocaleDateString('fa-AF', { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return ''; } };
    $('#gal').innerHTML = all.length ? all.map(x => `<figure><img src="${x.image}" alt="" loading="lazy"><figcaption><b>${esc(day(x.at || x.created_at))}</b>${x.prompt ? '<br>' + esc(x.prompt) : ''}${x.pending ? ' · منتظر انترنت' : ''}</figcaption></figure>`).join('') : '<p class="muted small">نمایشگاهت هنوز خالی است. اولین نقاشی‌ات را اضافه کن! 🖼️</p>';
  }

  window.StudyApp = { home, P: () => P, syncNow };
  document.addEventListener('DOMContentLoaded', async () => {
    // sign-ins from before usernames were saved: ask once more, so the test account can be recognised
    if (token() && !localStorage.getItem('study-user-v1')) localStorage.removeItem(TOKEN_KEY);
    home(); if (token()) { await pull(); if (P.name && $('#todaybar')) home(); syncNow(); } });
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
