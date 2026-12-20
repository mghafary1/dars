// Pictures for the readings in physics, chemistry and 10th grade math.
// Each picture is a small SVG attached to a reading section by its heading. Loaded after the content files.
(function () {
  const S = (inner, w = 300, h = 200) => `<svg viewBox="0 0 ${w} ${h}" class="fig" role="img" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  const T = (x, y, t, o = '') => `<text x="${x}" y="${y}" class="lbl" ${o}>${t}</text>`;
  const Ts = (x, y, t, o = '') => `<text x="${x}" y="${y}" font-size="12" ${/fill=/.test(o) ? '' : 'fill="var(--ink)"'} font-family="Vazirmatn, sans-serif" ${o}>${t}</text>`;
  const Tc = (y, t, w = 300, o = '') => `<text x="${w / 2}" y="${y}" text-anchor="middle" font-size="12" fill="var(--ink)" font-family="Vazirmatn, sans-serif" ${o}>${t}</text>`;
  const arrowDefs = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--ink)"/></marker>
    <marker id="aho" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#f97316"/></marker></defs>`;
  const arr = (x1, y1, x2, y2, c = 'var(--ink)', m = 'ah', w = 2.5) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" marker-end="url(#${m})"/>`;
  const box = (x, y, w, h, t, fill = 'var(--soft)') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="var(--accent)" stroke-width="1.5"/><text x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle" font-size="11" fill="var(--ink)" font-family="Vazirmatn, sans-serif">${t}</text>`;

  // ---------- physics ----------
  const sciMethod = () => { const st = ['مشاهده و جمع کردن معلومات', 'فرضیه: یک جواب احتمالی', 'تجربه: امتحان فرضیه', 'تحلیل ارقام', 'قانون یا تیوری', 'پیش‌بینی', 'کنترول'];
    let g = arrowDefs; st.forEach((t, i) => { g += box(70, 6 + i * 34, 160, 24, t); if (i < st.length - 1) g += arr(150, 30 + i * 34, 150, 39 + i * 34, 'var(--muted)', 'ah', 1.5); });
    g += `<path d="M232 66 C 285 66, 285 18, 234 18" fill="none" stroke="#e11d48" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#ah)"/>` + Ts(240, 50, 'غلط بود؟', 'fill="#e11d48"');
    return S(g, 300, 245); };
  const ruler = () => { let g = `<rect x="20" y="70" width="260" height="40" rx="4" fill="#fde68a" stroke="#a16207"/>`;
    for (let i = 0; i <= 30; i++) { const x = 30 + i * 8, big = i % 10 === 0, mid = i % 5 === 0; g += `<line x1="${x}" y1="70" x2="${x}" y2="${70 + (big ? 22 : mid ? 15 : 9)}" stroke="#713f12" stroke-width="${big ? 2 : 1}"/>`; if (big) g += Ts(x - 6, 106, String(16 + i / 10)); }
    g += `<rect x="20" y="38" width="${30 + 8 * 8.4 - 20}" height="26" fill="var(--accent)" opacity=".7" rx="3"/>`;
    g += `<line x1="${30 + 8 * 8.4}" y1="30" x2="${30 + 8 * 8.4}" y2="72" stroke="#e11d48" stroke-width="2"/>` + Tc(24, 'کنارهٔ جسم: 16.84 cm', 300, 'style="fill:#e11d48"');
    g += Tc(140, '1، 6، 8 دقیق خوانده می‌شود. 4 تخمینی است.');
    return S(g, 300, 160); };
  const vectors = () => S(arrowDefs + `<line x1="40" y1="170" x2="250" y2="170" stroke="var(--line)"/><line x1="40" y1="170" x2="40" y2="20" stroke="var(--line)"/>
    ${arr(40, 160, 160, 160, 'var(--accent)')}${arr(160, 160, 160, 60, '#16a34a')}${arr(40, 160, 160, 60, '#f97316', 'aho', 3)}
    ${T(85, 182, '3 m شرق')}${T(168, 115, '4 m شمال')}${T(55, 100, '5 m')}`, 300, 200);
  const prefixes = () => { const p = [['گیگا G', '10⁹'], ['میگا M', '10⁶'], ['کیلو k', '10³'], ['واحد', '1'], ['سانتی c', '10⁻²'], ['ملی m', '10⁻³'], ['مایکرو µ', '10⁻⁶'], ['نانو n', '10⁻⁹']];
    let g = arrowDefs; p.forEach(([a, b], i) => { g += box(40, 10 + i * 26, 130, 22, a, i === 3 ? '#dcfce7' : 'var(--soft)') + Ts(185, 26 + i * 26, b); });
    g += arr(260, 20, 260, 200, 'var(--muted)', 'ah', 1.5) + Ts(232, 214, 'کوچک‌تر'); return S(g, 300, 225); };
  const parallax = () => S(arrowDefs + `<rect x="60" y="140" width="200" height="16" fill="#fde68a" stroke="#a16207"/><line x1="160" y1="140" x2="160" y2="120" stroke="var(--ink)" stroke-width="3"/>
    <circle cx="160" cy="40" r="10" fill="#16a34a"/>${Ts(176, 44, 'درست: مستقیم')}<line x1="160" y1="50" x2="160" y2="138" stroke="#16a34a" stroke-dasharray="4 3"/>
    <circle cx="60" cy="50" r="10" fill="#e11d48"/>${Ts(20, 30, 'غلط: از کنار')}<line x1="66" y1="58" x2="190" y2="140" stroke="#e11d48" stroke-dasharray="4 3"/>`, 300, 170);

  // ---------- chemistry ----------
  const nucleus = (cx, cy, n = 6) => { let g = ''; for (let i = 0; i < n; i++) { const a = i * 2.4, r = 4 + 3 * Math.sqrt(i); g += `<circle cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(cy + r * Math.sin(a)).toFixed(1)}" r="5" fill="${i % 2 ? '#e11d48' : '#94a3b8'}"/>`; } return g; };
  const bohr = (shells = [2, 8, 1]) => { const cx = 150, cy = 110; let g = '';
    shells.forEach((k, s) => { const r = 32 + s * 28; g += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--muted)" stroke-dasharray="3 3"/>`;
      for (let j = 0; j < k; j++) { const a = j * 2 * Math.PI / k + s; g += `<circle cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(cy + r * Math.sin(a)).toFixed(1)}" r="4.5" fill="var(--accent)"/>`; }
      g += `<text x="${cx}" y="${cy - r - 4}" text-anchor="middle" font-size="11" fill="var(--muted)" font-family="sans-serif">n=${s + 1}</text>`; });
    return g + nucleus(cx, cy, 7); };
  const atomParts = () => S(bohr([2, 6]) + `<circle cx="20" cy="190" r="5" fill="#e11d48"/>${Ts(30, 194, 'پروتون (+)')}<circle cx="110" cy="190" r="5" fill="#94a3b8"/>${Ts(120, 194, 'نیوترون')}<circle cx="200" cy="190" r="4.5" fill="var(--accent)"/>${Ts(210, 194, 'الکترون (−)')}`, 300, 205);
  const plum = () => { let g = `<circle cx="150" cy="95" r="75" fill="#fecaca" stroke="#e11d48"/>`; const pts = [[110, 60], [170, 50], [200, 100], [130, 120], [95, 100], [160, 140], [185, 70], [140, 80]];
    pts.forEach(([x, y]) => { g += `<circle cx="${x}" cy="${y}" r="7" fill="var(--accent)"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" fill="#fff">−</text>`; });
    return S(g + Tc(190, 'گلولهٔ مثبت، الکترون‌ها مثل کشمش'), 300, 200); };
  const goldFoil = () => { let g = arrowDefs + `<rect x="150" y="20" width="8" height="170" fill="#facc15" stroke="#a16207"/>` + Ts(140, 14, 'ورق طلا');
    [40, 70, 130, 160, 185].forEach(y => { g += arr(20, y, 290, y, 'var(--muted)', 'ah', 1.5); });
    g += `<path d="M20 100 L150 100 L280 60" fill="none" stroke="#f97316" stroke-width="2" marker-end="url(#aho)"/>`;
    g += `<path d="M20 112 L148 112 L30 140" fill="none" stroke="#e11d48" stroke-width="2.5" marker-end="url(#ah)"/>`;
    g += `<circle cx="154" cy="106" r="5" fill="#e11d48"/>` + Ts(166, 122, 'هسته') + Tc(205, 'بیشتر ذره‌ها مستقیم گذشتند');
    return S(g, 300, 215); };
  const spectra = () => { let g = '<defs><linearGradient id="rb" x1="0" x2="1"><stop offset="0" stop-color="#7c3aed"/><stop offset=".2" stop-color="#2563eb"/><stop offset=".4" stop-color="#16a34a"/><stop offset=".6" stop-color="#facc15"/><stop offset=".8" stop-color="#f97316"/><stop offset="1" stop-color="#dc2626"/></linearGradient></defs>';
    g += `<rect x="20" y="30" width="260" height="34" fill="url(#rb)"/>` + Ts(20, 22, 'طیف مسلسل (نور آفتاب)');
    g += `<rect x="20" y="110" width="260" height="34" fill="#111827"/>` + Ts(20, 102, 'طیف خطی هایدروجن');
    [[44, '#7c3aed'], [62, '#4f46e5'], [110, '#06b6d4'], [252, '#dc2626']].forEach(([x, c]) => { g += `<rect x="${x}" y="110" width="4" height="34" fill="${c}"/>`; });
    return S(g, 300, 160); };
  const jump = () => { const cx = 130, cy = 100; let g = arrowDefs;
    [30, 55, 80].forEach((r, i) => { g += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--muted)" stroke-dasharray="3 3"/><text x="${cx}" y="${cy + r + 12}" text-anchor="middle" font-size="11" fill="var(--muted)" font-family="sans-serif">n=${i + 1}</text>`; });
    g += nucleus(cx, cy, 3) + `<circle cx="${cx}" cy="${cy - 80}" r="5" fill="var(--accent)"/>` + arr(cx + 4, cy - 76, cx + 4, cy - 36, 'var(--accent)');
    g += `<path d="M${cx + 8} ${cy - 55} q 12 -8 24 0 t 24 0 t 24 0" fill="none" stroke="#f97316" stroke-width="2.5" marker-end="url(#aho)"/>` + `<text x="296" y="${cy - 66}" text-anchor="end" font-size="12" fill="#f97316" font-family="Vazirmatn, sans-serif">نور آزاد می‌شود</text>`;
    return S(g + Tc(212, 'الکترون از n=3 به n=1 می‌آید و نور می‌دهد'), 300, 220); };
  const orbitals = () => S(`<circle cx="70" cy="90" r="40" fill="#93c5fd" opacity=".7" stroke="var(--accent)"/>${T(62, 160, 's')}${Ts(40, 180, 'کروی')}
    <ellipse cx="210" cy="55" rx="22" ry="38" fill="#fdba74" opacity=".8" stroke="#f97316"/><ellipse cx="210" cy="125" rx="22" ry="38" fill="#fdba74" opacity=".8" stroke="#f97316"/><circle cx="210" cy="90" r="3" fill="var(--ink)"/>${T(240, 95, 'p')}${Ts(195, 180, 'دمبل')}`, 300, 190);
  const hund = () => { const cell = (x, y, ups) => `<rect x="${x}" y="${y}" width="30" height="30" fill="none" stroke="var(--ink)"/>` + ups.map((u, i) => `<text x="${x + 9 + i * 10}" y="${y + 22}" font-size="18" fill="var(--accent)">${u}</text>`).join('');
    return S(Ts(10, 30, 'نایتروجن 2p³') + cell(120, 10, ['↑']) + cell(152, 10, ['↑']) + cell(184, 10, ['↑']) + Ts(10, 85, 'اکسیجن 2p⁴') + cell(120, 65, ['↑', '↓']) + cell(152, 65, ['↑']) + cell(184, 65, ['↑']) + Ts(10, 130, 'اول یکی یکی، بعد جوره.'), 300, 145); };
  const fillOrder = () => { const o = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p']; let g = arrowDefs;
    o.forEach((t, i) => { const row = i < 4 ? 0 : 1, col = row ? 7 - i : i, x = 20 + col * 70, y = 20 + row * 70;
      g += `<rect x="${x}" y="${y}" width="46" height="32" rx="8" fill="${t === '4s' ? '#fed7aa' : t === '3d' ? '#fecaca' : 'var(--soft)'}" stroke="var(--accent)"/><text x="${x + 23}" y="${y + 21}" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)" font-family="sans-serif">${t}</text>`;
      if (i < 3) g += arr(x + 48, y + 16, x + 66, y + 16, 'var(--muted)', 'ah', 1.5);
      else if (i === 3) g += arr(x + 23, y + 34, x + 23, y + 66, 'var(--muted)', 'ah', 1.5);
      else if (i < 7) g += arr(x - 2, y + 16, x - 20, y + 16, 'var(--muted)', 'ah', 1.5); });
    return S(g + Tc(150, '4s پیش از 3d پر می‌شود (n + l کوچک‌تر)'), 300, 160); };
  // ---------- math 10 ----------
  const squareAB = () => S(`<rect x="60" y="20" width="110" height="110" fill="#bfdbfe" stroke="var(--ink)"/><rect x="170" y="20" width="50" height="110" fill="#fed7aa" stroke="var(--ink)"/>
    <rect x="60" y="130" width="110" height="50" fill="#fed7aa" stroke="var(--ink)"/><rect x="170" y="130" width="50" height="50" fill="#bbf7d0" stroke="var(--ink)"/>
    ${T(103, 80, 'a²')}${T(183, 80, 'ab')}${T(103, 160, 'ab')}${T(185, 160, 'b²')}${Ts(110, 14, 'a')}${Ts(192, 14, 'b')}${Ts(44, 80, 'a')}${Ts(44, 160, 'b')}`, 280, 190);
  const synthFig = () => { const c = ['1', '−5', '6'], m = ['', '2', '−6'], r = ['1', '−3', '0']; let g = `<line x1="60" y1="20" x2="60" y2="110" stroke="var(--ink)" stroke-width="2"/><line x1="60" y1="80" x2="260" y2="80" stroke="var(--ink)" stroke-width="2"/>${T(30, 45, '2')}`;
    c.forEach((v, i) => { g += T(90 + i * 60, 40, v) + T(90 + i * 60, 70, m[i]) + T(90 + i * 60, 105, r[i], i === 2 ? 'style="fill:#e11d48"' : ''); });
    return S(g + Ts(70, 135, 'خارج قسمت: x − 3 • باقی‌مانده: 0'), 280, 145); };

  const ATTACH = {
    'p10c1-1': { 'میتود علمی: فزیک‌دان‌ها چطور کار می‌کنند؟': sciMethod },
    'p10c2-1': { 'ارقام قابل اهمیت': ruler },
    'p10c2-2': { 'پیشوندها: واحدهای بزرگ و کوچک': prefixes, 'کمیت‌های وکتوری و سکالری': vectors },
    'p10c2-3': { 'اشتباه انسانی': parallax },
    'k10c1-1': { 'تامسن و الکترون': plum, 'رادرفورد و هسته': goldFoil, 'سه ذرهٔ اصلی اتوم': atomParts },
    'k10c1-2': { 'هر عنصر رنگ‌های خودش را دارد': spectra, 'مودل بور (1913)': () => S(bohr([2, 8, 1]), 300, 220), 'بالا رفتن و پایین آمدن الکترون': jump },
    'k10c1-3': { '2. نمبر کوانتم فرعی (l)': orbitals },
    'k10c1-4': { 'ترتیب پر شدن': fillOrder, 'قانون هوند': hund },
    'm10c1-3': { 'مطابقت‌ها: میان‌برهای مشهور': squareAB },
    'm10c1-4': { 'تقسیم ترکیبی: راه کوتاه': synthFig },
  };
  (window.SUBJECTS || []).forEach(s => s.chapters.forEach(c => c.units.forEach(u => {
    const m = ATTACH[u.id]; if (!m) return;
    (u.reading || []).forEach(b => { if (b.h && m[b.h] && !b.fig) b.fig = m[b.h](); });
  })));
  window.FIGS_ATTACHED = Object.values(ATTACH).reduce((n, m) => n + Object.keys(m).length, 0);
})();
