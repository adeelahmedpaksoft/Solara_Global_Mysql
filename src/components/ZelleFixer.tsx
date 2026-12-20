'use client';
import { useEffect } from 'react';
import { useLang } from '@/lib/lang';

const RE = /زيل(?!\s*\(Zelle\))/g;

/**
 * Arabic: wherever the (automatic) translation writes "زيل", add "(Zelle)" in English next to it.
 * Text we write ourselves already has it, so this only touches machine-translated text.
 */
export function ZelleFixer() {
  const lang = useLang();
  useEffect(() => {
    if (lang !== 'ar') return;
    const fix = (root: Node) => {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let n: Node | null;
      while ((n = w.nextNode())) {
        const t = n.nodeValue;
        if (t && t.includes('زيل') && RE.test(t)) {
          RE.lastIndex = 0;
          n.nodeValue = t.replace(RE, 'زيل (Zelle)');
        }
        RE.lastIndex = 0;
      }
    };
    fix(document.body);
    const mo = new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === 'characterData') fix(m.target.parentNode ?? document.body);
        else m.addedNodes.forEach((a) => fix(a));
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => mo.disconnect();
  }, [lang]);
  return null;
}
