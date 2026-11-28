import type { AgreementStatus } from '@/lib/types';
import { CheckCircle2, Clock, FileEdit, ShieldCheck, ShieldX } from 'lucide-react';

const MAP: Record<AgreementStatus, { label: string; cls: string; Icon: typeof Clock }> = {
  draft: { label: 'Draft', cls: 'bg-slate-500/15 text-slate-300 border-slate-400/20', Icon: FileEdit },
  awaiting_first: { label: 'Awaiting First Party', cls: 'bg-amber-500/15 text-amber-300 border-amber-400/25', Icon: Clock },
  awaiting_second: { label: 'Awaiting Second Party', cls: 'bg-sky-500/15 text-sky-300 border-sky-400/25', Icon: Clock },
  confirmed: { label: 'Confirmed', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25', Icon: CheckCircle2 },
  rejected: { label: 'Rejected', cls: 'bg-rose-500/15 text-rose-300 border-rose-400/25', Icon: ShieldX },
};

export function StatusBadge({ status }: { status: AgreementStatus }) {
  const { label, cls, Icon } = MAP[status];
  return (
    <span className={`chip border ${cls}`}>
      <Icon size={12} strokeWidth={2.5} />
      {label}
    </span>
  );
}

export function DemoBadge({ text = 'Demo only' }: { text?: string }) {
  return (
    <span className="chip border border-amber-400/30 bg-amber-500/10 text-amber-300">
      <ShieldCheck size={12} />
      {text}
    </span>
  );
}
