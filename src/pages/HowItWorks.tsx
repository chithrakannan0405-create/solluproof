import { Info, Lock, Mic, PenLine, Printer, Users } from 'lucide-react';

const STEPS = [
  {
    icon: Mic,
    title: '1. Speak or type',
    text: 'Describe the agreement naturally in English or Tamil — who it is between, the work, the payment, the deadline. If your browser does not support voice input, type it instead.',
  },
  {
    icon: PenLine,
    title: '2. Review the extracted record',
    text: 'SolluProof pulls out names, amounts, dates and responsibilities, then asks simple follow-up questions for anything missing. It never invents details — you edit and confirm everything.',
  },
  {
    icon: Users,
    title: '3. Both parties confirm (demo)',
    text: 'Each party gets a confirmation step. In this prototype, confirmations are simulated and clearly labelled DEMO ONLY — no real person has verified or signed anything.',
  },
  {
    icon: Printer,
    title: '4. Keep your proof receipt',
    text: 'Download or print a structured receipt with a unique reference ID. It is an informational record of what was said — not automatically a legally enforceable contract.',
  },
];

export function HowItWorks() {
  return (
    <div className="animate-fade-up mx-auto max-w-3xl space-y-8">
      <header className="text-center">
        <span className="chip border border-electric-500/30 bg-electric-500/10 text-electric-300">
          <Info size={12} /> About SolluProof
        </span>
        <h1 className="mt-3 font-serif text-4xl text-white">How It Works</h1>
        <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-slate-400">
          In India, countless agreements are made with a handshake and a promise. SolluProof gives freelancers,
          vendors, tutors and independent workers a simple way to record those words before they are forgotten.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {STEPS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="glass glass-hover p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-electric-500/25 to-violet-500/25 text-electric-300">
              <Icon size={18} />
            </div>
            <h2 className="mt-4 text-[15px] font-bold text-white">{title}</h2>
            <p className="mt-2 text-[13px] leading-relaxed text-slate-400">{text}</p>
          </div>
        ))}
      </div>

      <div className="glass flex items-start gap-3 p-5">
        <Lock size={18} className="mt-0.5 shrink-0 text-electric-400" />
        <div className="text-[13px] leading-relaxed text-slate-300">
          <p className="font-semibold text-white">Privacy and limits</p>
          <p className="mt-1 text-slate-400">
            Agreement records are stored locally on this device for the prototype. When AI analysis is enabled,
            it runs through a secure server configuration — your words are never sent anywhere else, and no API
            key ever reaches the browser. Voice recognition uses your browser's built-in engine.
          </p>
        </div>
      </div>
    </div>
  );
}
