import { CheckCircle2, Clock, FileEdit, FileText, Mic, Plus, ShieldCheck } from 'lucide-react';
import type { Agreement } from '@/lib/types';
import { activityEntries } from '@/lib/storage';
import { relativeTime } from '@/lib/format';
import { StatusBadge } from '@/components/StatusBadge';
import { Waveform } from '@/components/Waveform';

interface DashboardProps {
  agreements: Agreement[];
  onCreate: () => void;
  onOpen: (id: string) => void;
}

function StatCard({ label, value, icon: Icon, accent }: { label: string; value: number; icon: typeof Clock; accent: string }) {
  return (
    <div className="glass glass-hover p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="label-text">{label}</p>
          <p className="mt-1 font-mono text-3xl font-bold text-white">{value}</p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${accent}`}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

export function Dashboard({ agreements, onCreate, onOpen }: DashboardProps) {
  const total = agreements.length;
  const confirmed = agreements.filter((a) => a.status === 'confirmed').length;
  const pending = agreements.filter((a) => a.status === 'awaiting_first' || a.status === 'awaiting_second').length;
  const drafts = agreements.filter((a) => a.status === 'draft').length;
  const activity = activityEntries(agreements);
  const recent = [...agreements].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 4);

  return (
    <div className="animate-fade-up space-y-8">
      {/* Hero */}
      <section className="glass relative overflow-hidden p-8 sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-electric-600/20 blur-3xl" />
        <div className="relative max-w-2xl">
          <span className="chip border border-electric-500/30 bg-electric-500/10 text-electric-300">
            <ShieldCheck size={12} />
            Voice-first agreement records
          </span>
          <h1 className="mt-4 font-serif text-4xl leading-[1.15] text-white sm:text-5xl">
            Your Words. <span className="text-gradient">Your Agreement.</span> Your Proof.
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-slate-400">
            Speak naturally in English or Tamil. SolluProof turns everyday verbal agreements into clear,
            structured, shareable digital records — so every promise has a record.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button onClick={onCreate} className="btn-primary px-6 py-3 text-[15px]">
              <Plus size={18} />
              Create New Agreement
            </button>
            <span className="text-xs text-slate-500">Takes under 2 minutes</span>
          </div>
        </div>
        <div className="relative mt-8 opacity-70">
          <Waveform active bars={28} level={0.5} />
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Total Agreements" value={total} icon={FileText} accent="bg-electric-500/15 text-electric-400" />
        <StatCard label="Confirmed" value={confirmed} icon={CheckCircle2} accent="bg-emerald-500/15 text-emerald-400" />
        <StatCard label="Pending Confirmation" value={pending} icon={Clock} accent="bg-amber-500/15 text-amber-400" />
        <StatCard label="Drafts" value={drafts} icon={FileEdit} accent="bg-violet-500/15 text-violet-400" />
      </section>

      <div className="grid gap-6 xl:grid-cols-5">
        {/* Recent agreements */}
        <section className="glass p-6 xl:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">Recent Agreements</h2>
          </div>
          {recent.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <Mic size={28} className="text-slate-600" />
              <p className="text-sm text-slate-500">No agreements yet. Record your first one.</p>
              <button onClick={onCreate} className="btn-primary mt-2">
                <Plus size={16} /> Create New Agreement
              </button>
            </div>
          ) : (
            <ul className="space-y-2">
              {recent.map((a) => (
                <li key={a.id}>
                  <button
                    onClick={() => onOpen(a.id)}
                    className="glass-hover flex w-full items-center gap-4 rounded-xl border border-white/5 bg-white/[0.03] p-4 text-left"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-electric-500/15 text-electric-400">
                      <FileText size={17} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">
                        {a.service || 'Untitled agreement'}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {a.firstParty || 'First party'} &amp; {a.secondParty || 'Second party'} · {a.referenceId}
                      </p>
                    </div>
                    <StatusBadge status={a.status} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Activity */}
        <section className="glass p-6 xl:col-span-2">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-300">Recent Activity</h2>
          {activity.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">Nothing yet.</p>
          ) : (
            <ul className="space-y-3">
              {activity.map((e, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gradient-to-r from-electric-400 to-violet-400" />
                  <div className="min-w-0">
                    <p className="text-[13px] leading-snug text-slate-300">{e.label}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{relativeTime(e.at)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
