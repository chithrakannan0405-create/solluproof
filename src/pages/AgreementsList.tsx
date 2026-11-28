import { FileText, Mic, Plus } from 'lucide-react';
import type { Agreement } from '@/lib/types';
import { formatCurrency, relativeTime } from '@/lib/format';
import { StatusBadge } from '@/components/StatusBadge';

interface Props {
  agreements: Agreement[];
  onCreate: () => void;
  onOpen: (id: string) => void;
}

export function AgreementsList({ agreements, onCreate, onOpen }: Props) {
  const sorted = [...agreements].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  return (
    <div className="animate-fade-up space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-white">My Agreements</h1>
          <p className="mt-1 text-sm text-slate-400">{agreements.length} record{agreements.length === 1 ? '' : 's'} saved on this device.</p>
        </div>
        <button onClick={onCreate} className="btn-primary">
          <Plus size={16} /> Create New Agreement
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="glass flex flex-col items-center gap-4 p-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-electric-500/15 text-electric-400">
            <Mic size={24} />
          </div>
          <div>
            <h2 className="font-serif text-xl text-white">No agreements yet</h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-slate-400">
              Record a spoken agreement or type one out — SolluProof turns it into a clear, shareable record.
            </p>
          </div>
          <button onClick={onCreate} className="btn-primary mt-2">
            <Plus size={16} /> Create New Agreement
          </button>
        </div>
      ) : (
        <div className="grid gap-3">
          {sorted.map((a) => (
            <button
              key={a.id}
              onClick={() => onOpen(a.id)}
              className="glass glass-hover flex flex-wrap items-center gap-4 p-5 text-left"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-electric-500/25 to-violet-500/25 text-electric-300">
                <FileText size={19} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-white">{a.service || 'Untitled agreement'}</p>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {a.firstParty || 'First party'} &amp; {a.secondParty || 'Second party'} · {a.referenceId} · {formatCurrency(a.totalAmount)} · updated {relativeTime(a.updatedAt)}
                </p>
              </div>
              <StatusBadge status={a.status} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
