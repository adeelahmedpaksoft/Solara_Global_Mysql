'use client';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Send, Sparkles } from 'lucide-react';
import { useLang } from '@/lib/lang';

interface Msg { role: 'user' | 'assistant'; content: string; hello?: boolean }

/**
 * The assistant speaks the language the visitor selected: every text it shows (greeting, suggested questions,
 * placeholder, status and error messages) comes from this table, and the whole widget is notranslate so the Google
 * page translator never mixes in its own wording. The visitor's question is sent in the same language; the
 * server (app/ask/route.ts) translates it for matching and returns the answer in that language.
 */
interface Ui { hello: string; suggestions: string[]; title: string; subtitle: string; placeholder: string; typing: string; disclaimer: string; askAi: string; openLabel: string; foldLabel: string; inputLabel: string; sendLabel: string; widgetLabel: string; failed: string; offline: string }
const UI: Record<string, Ui> = {
  en: { hello: 'Hello! I am the Solara Global assistant. Ask me about the minimum investment, plans, payment methods or the investor portal.', suggestions: ['What is the minimum investment?', 'Which payment methods can I use?', 'How do the investment plans work?'], title: 'Solara AI Assistant', subtitle: 'Ask about our platform', placeholder: 'Type your question…', typing: 'Typing…', disclaimer: 'AI answers are for information only and are not financial advice.', askAi: 'Ask AI', openLabel: 'Open the AI assistant', foldLabel: 'Fold the assistant', inputLabel: 'Your question', sendLabel: 'Send', widgetLabel: 'AI assistant', failed: 'Sorry, something went wrong.', offline: 'Sorry, I could not connect. Please try again or use the Contact page.' },
  ar: { hello: 'مرحبًا! أنا مساعد سولارا جلوبال. اسألني عن الحد الأدنى للاستثمار أو الخطط أو طرق الدفع أو بوابة المستثمر.', suggestions: ['ما هو الحد الأدنى للاستثمار؟', 'ما هي طرق الدفع المتاحة؟', 'كيف تعمل خطط الاستثمار؟'], title: 'مساعد سولارا الذكي', subtitle: 'اسأل عن منصتنا', placeholder: 'اكتب سؤالك…', typing: 'يكتب…', disclaimer: 'إجابات الذكاء الاصطناعي للاطلاع فقط وليست نصيحة مالية.', askAi: 'منصتنا الذكية', openLabel: 'افتح المساعد الذكي', foldLabel: 'اطوِ المساعد', inputLabel: 'سؤالك', sendLabel: 'إرسال', widgetLabel: 'المساعد الذكي', failed: 'عذرًا، حدث خطأ ما.', offline: 'عذرًا، تعذر الاتصال. يرجى المحاولة مرة أخرى أو استخدام صفحة التواصل.' },
  fr: { hello: "Bonjour ! Je suis l'assistant de Solara Global. Posez-moi vos questions sur l'investissement minimum, les plans, les moyens de paiement ou le portail investisseur.", suggestions: ["Quel est l'investissement minimum ?", 'Quels moyens de paiement puis-je utiliser ?', 'Comment fonctionnent les plans d’investissement ?'], title: 'Assistant IA Solara', subtitle: 'Posez vos questions sur notre plateforme', placeholder: 'Écrivez votre question…', typing: 'Écriture…', disclaimer: "Les réponses de l'IA sont données à titre informatif et ne constituent pas un conseil financier.", askAi: "Demander à l'IA", openLabel: "Ouvrir l'assistant IA", foldLabel: "Réduire l'assistant", inputLabel: 'Votre question', sendLabel: 'Envoyer', widgetLabel: 'Assistant IA', failed: "Désolé, une erreur s'est produite.", offline: "Désolé, connexion impossible. Veuillez réessayer ou utiliser la page Contact." },
  es: { hello: '¡Hola! Soy el asistente de Solara Global. Pregúntame sobre la inversión mínima, los planes, los métodos de pago o el portal del inversor.', suggestions: ['¿Cuál es la inversión mínima?', '¿Qué métodos de pago puedo usar?', '¿Cómo funcionan los planes de inversión?'], title: 'Asistente de IA de Solara', subtitle: 'Pregunta sobre nuestra plataforma', placeholder: 'Escribe tu pregunta…', typing: 'Escribiendo…', disclaimer: 'Las respuestas de la IA son solo informativas y no constituyen asesoramiento financiero.', askAi: 'Preguntar a la IA', openLabel: 'Abrir el asistente de IA', foldLabel: 'Minimizar el asistente', inputLabel: 'Tu pregunta', sendLabel: 'Enviar', widgetLabel: 'Asistente de IA', failed: 'Lo sentimos, algo salió mal.', offline: 'Lo sentimos, no se pudo conectar. Inténtalo de nuevo o usa la página de contacto.' },
  pt: { hello: 'Olá! Sou o assistente da Solara Global. Pergunte-me sobre o investimento mínimo, os planos, as formas de pagamento ou o portal do investidor.', suggestions: ['Qual é o investimento mínimo?', 'Quais formas de pagamento posso usar?', 'Como funcionam os planos de investimento?'], title: 'Assistente de IA da Solara', subtitle: 'Pergunte sobre a nossa plataforma', placeholder: 'Escreva a sua pergunta…', typing: 'A escrever…', disclaimer: 'As respostas da IA são apenas informativas e não constituem aconselhamento financeiro.', askAi: 'Perguntar à IA', openLabel: 'Abrir o assistente de IA', foldLabel: 'Recolher o assistente', inputLabel: 'A sua pergunta', sendLabel: 'Enviar', widgetLabel: 'Assistente de IA', failed: 'Desculpe, algo correu mal.', offline: 'Desculpe, não foi possível ligar. Tente novamente ou use a página de contacto.' },
  it: { hello: "Ciao! Sono l'assistente di Solara Global. Chiedimi dell'investimento minimo, dei piani, dei metodi di pagamento o del portale investitori.", suggestions: ["Qual è l'investimento minimo?", 'Quali metodi di pagamento posso usare?', 'Come funzionano i piani di investimento?'], title: 'Assistente IA di Solara', subtitle: 'Chiedi della nostra piattaforma', placeholder: 'Scrivi la tua domanda…', typing: 'Sta scrivendo…', disclaimer: "Le risposte dell'IA sono solo informative e non costituiscono consulenza finanziaria.", askAi: "Chiedi all'IA", openLabel: "Apri l'assistente IA", foldLabel: "Riduci l'assistente", inputLabel: 'La tua domanda', sendLabel: 'Invia', widgetLabel: 'Assistente IA', failed: 'Spiacenti, qualcosa è andato storto.', offline: 'Spiacenti, impossibile connettersi. Riprova o usa la pagina Contatti.' },
  ur: { hello: 'السلام علیکم! میں سولارا گلوبل کا اسسٹنٹ ہوں۔ مجھ سے کم از کم سرمایہ کاری، منصوبوں، ادائیگی کے طریقوں یا انویسٹر پورٹل کے بارے میں پوچھیں۔', suggestions: ['کم از کم سرمایہ کاری کتنی ہے؟', 'میں کون سے ادائیگی کے طریقے استعمال کر سکتا ہوں؟', 'سرمایہ کاری کے منصوبے کیسے کام کرتے ہیں؟'], title: 'سولارا اے آئی اسسٹنٹ', subtitle: 'ہمارے پلیٹ فارم کے بارے میں پوچھیں', placeholder: 'اپنا سوال لکھیں…', typing: 'لکھ رہا ہے…', disclaimer: 'اے آئی کے جوابات صرف معلومات کے لیے ہیں اور مالی مشورہ نہیں ہیں۔', askAi: 'منصتنا الذكية', openLabel: 'اے آئی اسسٹنٹ کھولیں', foldLabel: 'اسسٹنٹ بند کریں', inputLabel: 'آپ کا سوال', sendLabel: 'بھیجیں', widgetLabel: 'اے آئی اسسٹنٹ', failed: 'معذرت، کچھ غلط ہو گیا۔', offline: 'معذرت، رابطہ نہیں ہو سکا۔ دوبارہ کوشش کریں یا رابطہ صفحہ استعمال کریں۔' },
};

/** Floating assistant, bottom-right. The header arrow folds it back into the round button. */
export function AiAssistant() {
  const [open, setOpen] = useState(false);
  const lang = useLang();
  const ui = UI[lang] ?? UI.en;
  const [msgs, setMsgs] = useState<Msg[]>([{ role: 'assistant', content: '', hello: true }]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs, open, busy]);

  async function send(q: string) {
    const content = q.trim();
    if (!content || busy) return;
    const next = [...msgs, { role: 'user' as const, content }];
    setMsgs(next);
    setText('');
    setBusy(true);
    try {
      const r = await fetch('/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lang, messages: next.filter((m) => !m.hello).map(({ role, content }) => ({ role, content })) }) });
      const data = await r.json();
      setMsgs([...next, { role: 'assistant', content: data.reply ?? ui.failed }]);
    } catch {
      setMsgs([...next, { role: 'assistant', content: ui.offline }]);
    }
    setBusy(false);
  }

  if (!open)
    return (
      <button onClick={() => setOpen(true)} aria-label={ui.openLabel} translate="no" className="notranslate fixed bottom-5 end-5 z-50 inline-flex items-center gap-2 rounded-full bg-gold-gradient px-5 py-3.5 text-sm font-semibold text-navy-900 shadow-gold transition hover:brightness-105">
        <Sparkles size={18} /> {ui.askAi}
      </button>
    );

  return (
    <section aria-label={ui.widgetLabel} translate="no" dir="auto" className="notranslate fixed bottom-5 end-5 z-50 flex h-[min(520px,calc(100vh-2.5rem))] w-[min(380px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-2xl">
      <header className="flex items-center justify-between bg-navy-900 px-4 py-3 text-white">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-gold-gradient text-navy-900"><Sparkles size={16} /></span>
          <div><p className="text-sm font-semibold leading-tight">{ui.title}</p><p className="text-[11px] text-white/60">{ui.subtitle}</p></div>
        </div>
        <button onClick={() => setOpen(false)} aria-label={ui.foldLabel} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10"><ChevronDown size={20} /></button>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto bg-navy-50/40 p-4 text-sm">
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <p dir="auto" className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2.5 leading-relaxed ${m.role === 'user' ? 'bg-navy-800 text-white' : 'bg-white text-navy-800 shadow-sm'}`}>{m.hello ? ui.hello : m.content}</p>
          </div>
        ))}
        {msgs.length === 1 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {ui.suggestions.map((s) => <button key={s} onClick={() => send(s)} className="rounded-full border border-gold-400 bg-white px-3 py-1.5 text-xs text-navy-700 hover:bg-gold-50">{s}</button>)}
          </div>
        )}
        {busy && <p className="text-xs text-navy-400">{ui.typing}</p>}
        <div ref={end} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2 border-t border-navy-100 bg-white p-3">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder={ui.placeholder} aria-label={ui.inputLabel} className="input !py-2.5 text-sm" />
        <button disabled={busy || !text.trim()} aria-label={ui.sendLabel} className="btn btn-gold !px-4"><Send size={16} /></button>
      </form>
      <p className="bg-white px-4 pb-2 text-center text-[10px] text-navy-400">{ui.disclaimer}</p>
    </section>
  );
}
