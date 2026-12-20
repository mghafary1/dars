// Keeps formulas and numbers left-to-right inside Dari text.
(function () {
  const LRI = '\u2066', PDI = '\u2069';
  const C = 'A-Za-z0-9\u00B2\u00B3\u00B9\u2070-\u209F\u00B0\u221A\u03C0\u03B1-\u03C9\u0394\u03A3';
  const RUN = new RegExp(`[${C}(\\[|√−-][${C}\\s+\\-−×÷=<>≤≥≠≈().,/^%|'′·∘∈∞\\[\\]{}→↔]*[${C})\\]|%′}]|[${C}]`, 'g');
  function fixStr(s) {
    if (!/[A-Za-z0-9]/.test(s)) return s;
    let out = '', depth = 0, buf = '';
    const flush = () => { out += buf.replace(RUN, m => (/[A-Za-z0-9]/.test(m) && /[\s+\-−×÷=<>≤≥≈/^·]/.test(m.trim()) ? LRI + m + PDI : m)); buf = ''; };
    for (const ch of s) {
      if (ch === LRI || ch === '\u2067' || ch === '\u2068') { if (depth === 0) flush(); depth++; out += ch; continue; }
      if (ch === PDI && depth > 0) { depth--; out += ch; continue; }
      if (depth > 0) out += ch; else buf += ch;
    }
    flush(); return out;
  }
  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|svg|text|tspan)$/i;
  function fix(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => {
      for (let p = n.parentNode; p && p !== root.parentNode; p = p.parentNode) { if (SKIP.test(p.nodeName) || (p.getAttribute && p.getAttribute('dir') === 'ltr')) return NodeFilter.FILTER_REJECT; }
      return NodeFilter.FILTER_ACCEPT; } });
    const list = []; while (w.nextNode()) list.push(w.currentNode);
    for (const n of list) { const v = fixStr(n.data); if (v !== n.data) n.data = v; }
  }
  window.fixBidi = fix; window.fixBidiStr = fixStr;
  const start = () => { fix(document.body); new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) fix(n); else if (n.nodeType === 3 && n.parentNode) fix(n.parentNode); }).observe(document.body, { childList: true, subtree: true }); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
