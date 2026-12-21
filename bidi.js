// Keeps formulas and numbers left-to-right inside Dari text.
// It looks at each line of text as a whole (even when bold or colored words split it)
// and wraps every formula in invisible left-to-right marks.
(function () {
  const LRI = '\u2066', PDI = '\u2069';
  const C = 'A-Za-z0-9\u00B2\u00B3\u00B9\u2070-\u209F\u00B0\u221A\u03C0\u03B1-\u03C9\u0394\u03A3';
  const RUN = new RegExp(`[${C}(\\[|√−-][${C}\\s+\\-−×÷=<>≤≥≠≈().,/^%|'′·∘∈∞±⊥∥∠\\[\\]{}→↔]*[${C})\\]|%′}]|[${C}]`, 'g');
  function fixStr(s) {
    if (!/[A-Za-z0-9]/.test(s)) return s;
    let out = '', depth = 0, buf = '';
    const flush = () => { out += buf.replace(RUN, m0 => { const lead = (m0.match(/^\d+\.\s+/) || [''])[0]; const m = m0.slice(lead.length); return lead + (/[A-Za-z0-9]/.test(m) && (/[+\-−×÷=<>≤≥≈/^·∘±⊥∥]/.test(m) || /\d\s+[A-Za-zµ°Å]/.test(m)) ? LRI + m + PDI : m); }); buf = ''; };
    for (const ch of s) {
      if (ch === LRI || ch === '\u2067' || ch === '\u2068') { if (depth === 0) flush(); depth++; out += ch; continue; }
      if (ch === PDI && depth > 0) { depth--; out += ch; continue; }
      if (depth > 0) out += ch; else buf += ch;
    }
    flush(); return out;
  }
  const BLOCK = /^(P|DIV|LI|UL|OL|H[1-6]|BUTTON|LABEL|TD|TH|TR|TABLE|SECTION|ARTICLE|MAIN|HEADER|FOOTER|NAV|FIGURE|FIGCAPTION|SUMMARY|DETAILS|BLOCKQUOTE|FORM|DL|DT|DD|BR|HR)$/;
  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|SELECT|svg|SVG)$/;
  function fixGroup(nodes) {
    if (!nodes.length) return;
    const orig = nodes.map(n => n.data), all = orig.join('');
    const F = fixStr(all); if (F === all) return;
    let j = 0;
    nodes.forEach((n, k) => {
      let out = '';
      const o = orig[k]; for (let i = 0; i < o.length; i++) { const c = o[i]; while (j < F.length && F[j] !== c) out += F[j++]; out += c; j++; }
      if (k === nodes.length - 1) out += F.slice(j);
      if (out !== n.data) n.data = out;
    });
  }
  function walk(el, group) {
    for (let n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) { group.push(n); continue; }
      if (n.nodeType !== 1) continue;
      if (SKIP.test(n.nodeName) || n.namespaceURI === 'http://www.w3.org/2000/svg' || n.getAttribute('dir') === 'ltr') { fixGroup(group.splice(0)); continue; }
      if (BLOCK.test(n.nodeName)) { fixGroup(group.splice(0)); const g2 = []; walk(n, g2); fixGroup(g2); }
      else walk(n, group);
    }
  }
  function fix(root) {
    let el = root.nodeType === 1 ? root : root.parentNode; if (!el) return;
    // fix from the nearest block so a whole line is seen together
    while (el.parentNode && el.parentNode.nodeType === 1 && !BLOCK.test(el.nodeName) && el !== document.body) el = el.parentNode;
    if (SKIP.test(el.nodeName)) return;
    const g = []; walk(el, g); fixGroup(g);
  }
  window.fixBidi = fix; window.fixBidiStr = fixStr;
  let busy = false;
  const start = () => {
    fix(document.body);
    new MutationObserver(ms => {
      if (busy) return; busy = true;
      const seen = new Set();
      for (const m of ms) for (const n of m.addedNodes) { const t = n.nodeType === 1 ? n : n.parentNode; if (t && !seen.has(t)) { seen.add(t); fix(t); } }
      busy = false;
    }).observe(document.body, { childList: true, subtree: true });
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
