// Original step-by-step example drawings for the sketchbook lessons and the daily idea.
// Plain SVG drawn here; loaded after content-extra.js.
(function () {
  const S = (inner, w = 300, h = 170) => `<svg viewBox="0 0 ${w} ${h}" class="fig artfig" role="img" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  const cap = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="11" fill="var(--ink)" font-family="Vazirmatn, sans-serif">${t}</text>`;
  const step = (x, n) => `<circle cx="${x}" cy="12" r="9" fill="var(--accent)"/><text x="${x}" y="16" text-anchor="middle" font-size="11" fill="#fff" font-family="sans-serif">${n}</text>`;
  const light = 'stroke="#9ca3af" stroke-width="1" stroke-dasharray="3 3" fill="none"';
  const ink = 'stroke="#374151" stroke-width="2" fill="none" stroke-linecap="round"';
  const hatch = (x1, y1, x2, y2, n, dx = 0) => { let g = ''; for (let i = 0; i < n; i++) { const t = i / (n - 1); g += `<line x1="${x1 + (x2 - x1) * t}" y1="${y1}" x2="${x1 + (x2 - x1) * t + dx}" y2="${y2}" stroke="#6b7280" stroke-width="1"/>`; } return g; };

  // a tea cup in three steps: cylinder, outline with handle, shading
  const cupSteps = () => S(
    step(50, 1) + `<ellipse cx="50" cy="55" rx="30" ry="9" ${light}/><line x1="20" y1="55" x2="26" y2="120" ${light}/><line x1="80" y1="55" x2="74" y2="120" ${light}/><ellipse cx="50" cy="120" rx="24" ry="7" ${light}/>` + cap(50, 150, 'استوانه کمرنگ') +
    step(150, 2) + `<ellipse cx="150" cy="55" rx="30" ry="9" ${ink}/><path d="M120 55 L126 120 Q150 130 174 120 L180 55" ${ink}/><path d="M178 70 Q200 72 196 92 Q192 108 174 106" ${ink}/>` + cap(150, 150, 'خط اصلی و دسته') +
    step(250, 3) + `<ellipse cx="250" cy="55" rx="30" ry="9" ${ink}/><path d="M220 55 L226 120 Q250 130 274 120 L280 55" ${ink}/><path d="M278 70 Q300 72 296 92 Q292 108 274 106" ${ink}/>` +
      hatch(258, 64, 272, 118, 6, -2) + `<ellipse cx="256" cy="134" rx="30" ry="5" fill="#d1d5db"/>` + cap(250, 150, 'سایه بزن'), 300, 160);

  // a head from an oval with guide lines
  const headSteps = () => S(
    step(50, 1) + `<ellipse cx="50" cy="85" rx="30" ry="40" ${light}/><line x1="50" y1="45" x2="50" y2="125" ${light}/><line x1="20" y1="85" x2="80" y2="85" ${light}/>` + cap(50, 150, 'بیضی و خط وسط') +
    step(150, 2) + `<ellipse cx="150" cy="85" rx="30" ry="40" ${light}/><line x1="120" y1="85" x2="180" y2="85" ${light}/><line x1="120" y1="105" x2="180" y2="105" ${light}/>
      <ellipse cx="138" cy="85" rx="6" ry="3" ${ink}/><ellipse cx="162" cy="85" rx="6" ry="3" ${ink}/><path d="M150 88 L147 104 L153 104" ${ink}/><path d="M141 113 Q150 118 159 113" ${ink}/>` + cap(150, 150, 'چشم در نیمهٔ سر') +
    step(250, 3) + `<path d="M220 80 Q220 42 250 42 Q280 42 280 80 Q280 118 250 126 Q220 118 220 80" ${ink}/><path d="M220 75 Q235 45 280 70" ${ink}/>
      <ellipse cx="238" cy="85" rx="6" ry="3" ${ink}/><ellipse cx="262" cy="85" rx="6" ry="3" ${ink}/><path d="M250 88 L247 104 L253 104" ${ink}/><path d="M241 113 Q250 118 259 113" ${ink}/>` + cap(250, 150, 'مو و خط نهایی'), 300, 160);

  // proportions: a standing figure measured in head units
  const figureHeads = () => { let g = ''; const top = 14, u = 18;
    for (let i = 0; i <= 8; i++) { g += `<line x1="40" y1="${top + i * u}" x2="190" y2="${top + i * u}" stroke="#e5e7eb"/><text x="30" y="${top + i * u + 4}" text-anchor="end" font-size="9" fill="var(--muted)" font-family="sans-serif">${i}</text>`; }
    const cx = 115;
    g += `<ellipse cx="${cx}" cy="${top + u / 2}" rx="8" ry="${u / 2}" ${ink}/>`;
    g += `<path d="M${cx} ${top + u} L${cx} ${top + 4 * u}" ${ink}/><path d="M${cx - 18} ${top + 1.6 * u} L${cx + 18} ${top + 1.6 * u}" ${ink}/>`;
    g += `<path d="M${cx - 18} ${top + 1.6 * u} L${cx - 24} ${top + 4.2 * u}" ${ink}/><path d="M${cx + 18} ${top + 1.6 * u} L${cx + 24} ${top + 4.2 * u}" ${ink}/>`;
    g += `<path d="M${cx} ${top + 4 * u} L${cx - 12} ${top + 7.6 * u}" ${ink}/><path d="M${cx} ${top + 4 * u} L${cx + 12} ${top + 7.6 * u}" ${ink}/>`;
    g += `<rect x="${cx - 6}" y="${top}" width="12" height="${u}" fill="#fde68a" opacity=".5"/>`;
    g += `<text x="230" y="40" font-size="11" fill="var(--ink)" font-family="Vazirmatn, sans-serif" text-anchor="middle">قد = حدود</text><text x="230" y="56" font-size="11" fill="var(--ink)" font-family="Vazirmatn, sans-serif" text-anchor="middle">7 تا 8 سر</text>`;
    g += `<text x="230" y="90" font-size="11" fill="var(--ink)" font-family="Vazirmatn, sans-serif" text-anchor="middle">کمر نزدیک سر 3</text><text x="230" y="120" font-size="11" fill="var(--ink)" font-family="Vazirmatn, sans-serif" text-anchor="middle">نیمهٔ قد: سر 4</text>`;
    return S(g, 300, 170); };

  // measuring with a pencil held at arm's length
  const pencilMeasure = () => S(`<circle cx="60" cy="80" r="22" fill="#fde68a" stroke="#a16207"/><circle cx="54" cy="76" r="3" fill="#374151"/>
    <line x1="80" y1="80" x2="170" y2="80" stroke="#374151" stroke-width="2"/><rect x="170" y="40" width="8" height="90" fill="#f59e0b" stroke="#92400e"/><polygon points="170,130 178,130 174,142" fill="#374151"/>
    <rect x="225" y="40" width="40" height="90" fill="none" stroke="#374151" stroke-width="2"/><line x1="174" y1="40" x2="245" y2="40" ${light}/><line x1="174" y1="80" x2="245" y2="80" ${light}/>
    <path d="M180 60 L188 60" stroke="#e11d48" stroke-width="2"/>${cap(150, 160, 'با پنسل اندازه بگیر و مقایسه کن')}`, 300, 170);

  // light and shadow on a sphere: the five parts
  const sphereLight = () => S(`<defs><radialGradient id="sph" cx="35%" cy="32%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#d1d5db"/><stop offset=".7" stop-color="#6b7280"/><stop offset=".85" stop-color="#4b5563"/><stop offset="1" stop-color="#9ca3af"/></radialGradient></defs>
    <ellipse cx="170" cy="140" rx="70" ry="12" fill="#9ca3af" opacity=".6"/><circle cx="130" cy="88" r="50" fill="url(#sph)" stroke="#374151"/>
    <text x="20" y="22" font-size="20">☀️</text><line x1="40" y1="30" x2="100" y2="62" stroke="#f59e0b" stroke-width="2" stroke-dasharray="4 3"/>
    ${cap(250, 40, '1 روشن‌ترین نقطه')}${cap(250, 62, '2 روشن')}${cap(250, 84, '3 نیم‌سایه')}${cap(250, 106, '4 سایهٔ خود جسم')}${cap(250, 128, '5 سایهٔ افتاده')}
    <text x="112" y="74" font-size="10" fill="#111827" font-family="sans-serif">1</text><text x="132" y="92" font-size="10" fill="#111827" font-family="sans-serif">2</text><text x="150" y="108" font-size="10" fill="#f9fafb" font-family="sans-serif">3</text><text x="160" y="124" font-size="10" fill="#f9fafb" font-family="sans-serif">4</text><text x="200" y="146" font-size="10" fill="#111827" font-family="sans-serif">5</text>`, 300, 165);

  // pencil pressure scale
  const valueScale = () => { let g = ''; const tones = ['#f9fafb', '#e5e7eb', '#d1d5db', '#9ca3af', '#6b7280', '#374151', '#111827'];
    tones.forEach((c, i) => { g += `<rect x="${20 + i * 38}" y="20" width="36" height="36" fill="${c}" stroke="#374151"/>`; });
    return S(g + cap(150, 76, 'هفت درجه: از فشار کم تا زیاد'), 300, 90); };

  // colour wheel: primaries and secondaries
  const colourWheel = () => { const cx = 90, cy = 85, r = 60; const cols = [['#ef4444', 'سرخ'], ['#f97316', 'نارنجی'], ['#facc15', 'زرد'], ['#22c55e', 'سبز'], ['#3b82f6', 'آبی'], ['#8b5cf6', 'بنفش']]; let g = '';
    cols.forEach(([c], i) => { const a1 = (i * 60 - 90 - 30) * Math.PI / 180, a2 = (i * 60 - 90 + 30) * Math.PI / 180;
      g += `<path d="M${cx} ${cy} L${(cx + r * Math.cos(a1)).toFixed(1)} ${(cy + r * Math.sin(a1)).toFixed(1)} A${r} ${r} 0 0 1 ${(cx + r * Math.cos(a2)).toFixed(1)} ${(cy + r * Math.sin(a2)).toFixed(1)} Z" fill="${c}" stroke="#fff" stroke-width="2"/>`; });
    g += `<circle cx="${cx}" cy="${cy}" r="18" fill="var(--card)"/>`;
    g += cap(225, 40, 'سرخ + زرد = نارنجی') + cap(225, 64, 'زرد + آبی = سبز') + cap(225, 88, 'آبی + سرخ = بنفش') + cap(225, 120, 'برای تیره کردن:') + cap(225, 136, 'کمی از رنگ روبه‌رو');
    return S(g, 300, 160); };

  // warm near, cool far: a small landscape
  const warmCool = () => S(`<rect x="0" y="0" width="300" height="140" fill="#dbeafe"/><path d="M0 90 L60 50 L120 85 L190 40 L300 88 L300 140 L0 140 Z" fill="#93c5fd"/>
    <path d="M0 110 L80 80 L170 108 L250 86 L300 104 L300 140 L0 140 Z" fill="#86efac"/><path d="M0 140 L0 122 Q150 100 300 126 L300 140 Z" fill="#f59e0b"/>
    ${cap(70, 30, 'دور: سرد و کمرنگ')}${cap(230, 134, 'نزدیک: گرم و پررنگ')}`, 300, 145);

  // daily practice: the same apple on day 1 and day 30
  const progress = () => S(`<path d="M60 60 Q40 62 42 92 Q46 122 70 120 Q92 122 96 92 Q98 62 76 60 Q68 56 60 60" stroke="#6b7280" stroke-width="2" fill="none"/><line x1="68" y1="58" x2="70" y2="46" stroke="#6b7280" stroke-width="2"/>${cap(70, 150, 'روز اول')}
    <path d="M200 58 Q172 58 172 90 Q174 124 204 124 Q212 120 220 124 Q250 124 252 90 Q252 58 224 58 Q212 52 200 58" ${ink}/><path d="M212 56 Q214 44 220 40" ${ink}/><path d="M220 46 Q234 38 240 48 Q228 52 220 46" fill="#86efac" stroke="#15803d"/>
    ${hatch(232, 70, 246, 118, 6, -3)}<ellipse cx="216" cy="70" rx="7" ry="4" fill="#ffffff" stroke="none"/><ellipse cx="214" cy="132" rx="34" ry="5" fill="#d1d5db"/>${cap(212, 150, 'بعد از یک ماه')}`, 300, 160);

  const box3d = () => S(
    step(50, 1) + `<polygon points="25,70 55,55 85,70 55,85" ${light}/><line x1="25" y1="70" x2="25" y2="115" ${light}/><line x1="85" y1="70" x2="85" y2="115" ${light}/><line x1="55" y1="85" x2="55" y2="130" ${light}/><path d="M25 115 L55 130 L85 115" ${light}/>` + cap(50, 152, 'مکعب کمرنگ') +
    step(150, 2) + `<polygon points="125,70 155,55 185,70 155,85" ${ink}/><path d="M125 70 L125 115 L155 130 L185 115 L185 70" ${ink}/><line x1="155" y1="85" x2="155" y2="130" ${ink}/>` + cap(150, 152, 'خط‌های محکم') +
    step(250, 3) + `<polygon points="225,70 255,55 285,70 255,85" fill="#f3f4f6" stroke="#374151" stroke-width="2"/><polygon points="255,85 285,70 285,115 255,130" fill="#6b7280" stroke="#374151" stroke-width="2"/><polygon points="225,70 255,85 255,130 225,115" fill="#d1d5db" stroke="#374151" stroke-width="2"/><polygon points="255,130 285,115 300,124 270,140" fill="#9ca3af" opacity=".7"/>` + cap(250, 152, 'سه درجه رنگ'), 300, 160);

  const appleSteps = () => S(
    step(50, 1) + `<circle cx="50" cy="88" r="32" ${light}/><line x1="50" y1="56" x2="50" y2="120" ${light}/>` + cap(50, 150, 'یک دایره') +
    step(150, 2) + `<path d="M140 60 Q112 60 114 92 Q118 122 144 120 Q150 117 156 120 Q182 122 186 92 Q188 60 160 60 Q150 54 140 60" ${ink}/><path d="M150 58 Q152 46 158 42" ${ink}/>` + cap(150, 150, 'شکل سیب') +
    step(250, 3) + `<path d="M240 60 Q212 60 214 92 Q218 122 244 120 Q250 117 256 120 Q282 122 286 92 Q288 60 260 60 Q250 54 240 60" ${ink}/><path d="M250 58 Q252 46 258 42" ${ink}/>` + hatch(266, 72, 282, 116, 6, -3) + `<ellipse cx="252" cy="132" rx="32" ry="5" fill="#d1d5db"/>` + cap(250, 150, 'سایه'), 300, 160);

  const LESSON_FIGS = [cupSteps, headSteps, () => figureHeads() + pencilMeasure(), () => sphereLight() + valueScale(), () => colourWheel() + warmCool(), progress];
  (window.ART_LESSONS || []).forEach((l, i) => { if (LESSON_FIGS[i] && !l.fig) l.fig = LESSON_FIGS[i](); });
  // a 3-step example for the daily idea: picked by the kind of object in the prompt
  window.ART_EXAMPLE = (prompt) => {
    if (/پیاله|کتری|دیگ|بوتل|استوانه/.test(prompt)) return cupSteps();
    if (/چهره|صورت|چشم/.test(prompt)) return headSteps();
    if (/سیب|انار|میوه|دایره/.test(prompt)) return appleSteps();
    if (/مکعب|کتاب|خانه|چوکی|کلید|کفش/.test(prompt)) return box3d();
    if (/سایه|آفتاب/.test(prompt)) return sphereLight();
    if (/کوه|آسمان|جاده|کلکین|درخت/.test(prompt)) return warmCool();
    return [cupSteps, appleSteps, box3d][Math.floor(Date.now() / 864e5) % 3]();
  };
})();
