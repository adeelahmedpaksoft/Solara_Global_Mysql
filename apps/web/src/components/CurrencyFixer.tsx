'use client';
import { useEffect } from 'react';

/**
 * The site works in US dollars only. Browser auto-translation (Google) sometimes localises "$507" into "R$ 507" (Portuguese),
 * "507 $" (French/Spanish), "US$ 507", "507 دولار" and so on. This turns any of those back into "$507" - belt and braces
 * on top of the notranslate <Money> component.
 */
const PATTERNS: [RegExp, string][] = [
  [/(?:R\$|US\$|USD|U\$S|\$US|U\$)\s*([0-9][0-9.,]*)/g, '$$$1'],
  [/([0-9][0-9.,]*)\s*(?:US\$|USD|\$US|\$|دولارًا|دولارا|دولار|ڈالرز|ڈالر|dólares|dólar|dollars|dollaro|dollari|dollar|dolary)(?![A-Za-z])/gi, '$$$1'],
];

export function CurrencyFixer() {
  useEffect(() => {
    const fix = (root: Node) => {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let n: Node | null;
      while ((n = w.nextNode())) {
        const t = n.nodeValue;
        if (!t || !/[0-9]/.test(t)) continue;
        const el = n.parentElement;
        if (el && el.closest('script,style,textarea,input')) continue;
        let out = t;
        for (const [re, rep] of PATTERNS) out = out.replace(re, rep);
        if (out !== t) n.nodeValue = out;
      }
    };
    let busy = false;
    const run = (nodes: Node[]) => {
      if (busy) return;
      busy = true;
      try { nodes.forEach(fix); } finally { busy = false; }
    };
    run([document.body]);
    const mo = new MutationObserver((list) => {
      const nodes: Node[] = [];
      for (const m of list) {
        if (m.type === 'characterData') nodes.push(m.target.parentNode ?? document.body);
        else m.addedNodes.forEach((a) => nodes.push(a));
      }
      run(nodes);
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => mo.disconnect();
  }, []);
  return null;
}
