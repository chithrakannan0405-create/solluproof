import { BadgeCheck, Download, Printer, ShieldAlert } from 'lucide-react';
import type { Agreement } from '@/lib/types';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/format';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-slate-200/80 py-2.5 print:py-2">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</span>
      <span className="text-right text-[13px] font-medium text-slate-800">{value}</span>
    </div>
  );
}

export function Receipt({ agreement: a }: { agreement: Agreement }) {
  const download = () => {
    const win = window.open('', '_blank');
    if (!win) return;
    const content = document.getElementById('receipt-print-area');
    if (!content) return;
    win.document.write(`<!doctype html><html><head><title>SolluProof Receipt ${a.referenceId}</title>
      <style>
        body{font-family:system-ui,sans-serif;margin:40px;color:#1e293b;}
        img{display:none;}
        .receipt{max-width:720px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;padding:32px;}
        h1{font-size:22px;margin:0 0 4px;} .muted{color:#64748b;font-size:12px;}
        .row{display:flex;justify-content:space-between;border-bottom:1px solid #e2e8f0;padding:8px 0;font-size:13px;}
        .row span:first-child{color:#64748b;text-transform:uppercase;font-size:11px;font-weight:600;}
        .note{margin-top:16px;font-size:11px;color:#f59e0b;border:1px solid #fde68a;background:#fffbeb;padding:10px;border-radius:8px;}
      </style></head><body><div class="receipt">${content.innerHTML}</div></body></html>`);
    win.document.close();
    setTimeout(() => win.print(), 400);
  };

  return (
    <div className="animate-fade-up space-y-5">
      <div className="print-hidden flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <BadgeCheck size={17} className="text-emerald-400" />
          Digital proof receipt
        </div>
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="btn-secondary">
            <Printer size={15} /> Print
          </button>
          <button onClick={download} className="btn-primary">
            <Download size={15} /> Download PDF
          </button>
        </div>
      </div>

      <div className="glass print-area mx-auto max-w-3xl p-8 sm:p-10 print:border-0 print:shadow-none" id="receipt-print-area">
        {/* Receipt head */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-electric-500/40 pb-5 print:border-slate-300">
          <div className="flex items-center gap-3">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-10 w-10 text-electric-500 print:hidden">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            <div>
              <p className="font-serif text-xl font-semibold text-white print:text-slate-900">SolluProof</p>
              <p className="text-[11px] text-slate-400 print:text-slate-500">Every Promise Deserves a Record</p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-mono text-sm font-bold text-electric-300 print:text-electric-600">{a.referenceId}</p>
            <p className="text-[11px] text-slate-400 print:text-slate-500">Recorded {formatDateTime(a.createdAt)}</p>
          </div>
        </div>

        {/* Parties */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {([
            ['First Party (needs the work)', a.firstParty || '—'],
            ['Second Party (provides the service)', a.secondParty || '—'],
          ] as const).map(([label, name]) => (
            <div key={label} className="rounded-xl border border-white/10 bg-white/[0.04] p-4 print:border-slate-200 print:bg-white">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 print:text-slate-500">{label}</p>
              <p className="mt-1 text-[15px] font-bold text-white print:text-slate-900">{name}</p>
            </div>
          ))}
        </div>

        {/* Work + payment */}
        <div className="mt-6">
          <Row label="Work / Service" value={a.service || '—'} />
          <Row label="Total Amount" value={formatCurrency(a.totalAmount)} />
          <Row label="Advance Paid" value={formatCurrency(a.advance)} />
          <Row label="Remaining Payment" value={formatCurrency(a.remaining)} />
          <Row label="Start Date" value={formatDate(a.startDate)} />
          <Row label="Deadline" value={formatDate(a.deadline)} />
        </div>

        {/* Responsibilities */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 print:border-slate-200 print:bg-white">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 print:text-slate-500">First Party Responsibilities</p>
            <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-slate-200 print:text-slate-800">{a.firstPartyResponsibilities || '—'}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 print:border-slate-200 print:bg-white">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 print:text-slate-500">Second Party Responsibilities</p>
            <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-slate-200 print:text-slate-800">{a.secondPartyResponsibilities || '—'}</p>
          </div>
        </div>

        {a.conditions && (
          <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.04] p-4 print:border-slate-200 print:bg-white">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 print:text-slate-500">Additional Conditions</p>
            <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-slate-200 print:text-slate-800">{a.conditions}</p>
          </div>
        )}

        {/* Status */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-electric-500/25 bg-electric-500/[0.08] p-4 print:border-slate-300 print:bg-slate-50">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 print:text-slate-500">Confirmation Status</p>
            <p className="mt-0.5 text-sm font-bold text-white print:text-slate-900">
              First party: {a.firstPartyConfirmed ? 'Confirmed' : 'Not confirmed'} · Second party: {a.secondPartyConfirmed ? 'Confirmed' : 'Not confirmed'}
            </p>
          </div>
          <span className="chip border border-white/15 bg-white/10 text-slate-200 print:border-slate-300 print:text-slate-700">
            DEMO ONLY — simulated confirmations
          </span>
        </div>

        {/* Disclaimer */}
        <div className="mt-6 flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-500/[0.07] p-4 print:border-amber-300 print:bg-amber-50">
          <ShieldAlert size={16} className="mt-0.5 shrink-0 text-amber-400 print:text-amber-600" />
          <p className="text-[11.5px] leading-relaxed text-amber-200/90 print:text-amber-800">
            This record reflects what was said and typed into SolluProof at the time shown. It is an informational
            record of a verbal agreement, not a substitute for a written contract, and it is not automatically
            legally enforceable. Confirmations in this prototype are simulated (DEMO ONLY) — no real person has
            verified or signed anything. For disputes, consult a legal professional.
          </p>
        </div>
      </div>
    </div>
  );
}
