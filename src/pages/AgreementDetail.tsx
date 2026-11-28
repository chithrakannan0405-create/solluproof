import { useState } from 'react';
import {
  ArrowLeft, BadgeCheck, Ban, CheckCircle2, Clock, Download, Edit3, FileText, Pencil,
  Printer, Save, Send, ShieldCheck, Users, X,
} from 'lucide-react';
import type { Agreement } from '@/lib/types';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/format';
import { StatusBadge, DemoBadge } from '@/components/StatusBadge';
import { Receipt } from '@/components/Receipt';

type Tab = 'document' | 'confirmation' | 'receipt';

interface DetailProps {
  agreement: Agreement;
  onBack: () => void;
  onUpdate: (a: Agreement) => void;
}

function Field({
  label, value, onChange, editing, placeholder, textarea = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  editing: boolean;
  placeholder?: string;
  textarea?: boolean;
}) {
  if (editing) {
    return (
      <div>
        <label className="label-text">{label}</label>
        {textarea ? (
          <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3} className="input-field mt-1.5 resize-y" placeholder={placeholder} />
        ) : (
          <input value={value} onChange={(e) => onChange(e.target.value)} className="input-field mt-1.5" placeholder={placeholder} />
        )}
      </div>
    );
  }
  return (
    <div>
      <p className="label-text">{label}</p>
      <p className="mt-1 whitespace-pre-wrap text-[14px] leading-relaxed text-slate-200">{value || '—'}</p>
    </div>
  );
}

export function AgreementDetail({ agreement: a, onBack, onUpdate }: DetailProps) {
  const [tab, setTab] = useState<Tab>('document');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Agreement>(a);
  const [savedNote, setSavedNote] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  const startEdit = () => { setDraft(a); setEditing(true); setTab('document'); };
  const saveEdit = () => {
    const updated: Agreement = {
      ...draft,
      updatedAt: new Date().toISOString(),
    };
    onUpdate(updated);
    setEditing(false);
    setSavedNote(true);
    setTimeout(() => setSavedNote(false), 2500);
  };

  const confirmAs = (party: 'first' | 'second') => {
    let updated: Agreement = { ...a, updatedAt: new Date().toISOString() };
    if (party === 'first') {
      updated.firstPartyConfirmed = true;
      updated.status = a.secondPartyConfirmed ? 'confirmed' : 'awaiting_second';
    } else {
      updated.secondPartyConfirmed = true;
      updated.status = a.firstPartyConfirmed ? 'confirmed' : 'awaiting_first';
    }
    if (a.status === 'draft') updated.status = party === 'first' ? 'awaiting_second' : 'awaiting_first';
    if (updated.firstPartyConfirmed && updated.secondPartyConfirmed) updated.status = 'confirmed';
    onUpdate(updated);
  };

  const reject = () => {
    const reason = rejectionReason.trim();
    onUpdate({
      ...a,
      status: 'rejected',
      updatedAt: new Date().toISOString(),
      conditions: reason ? `${a.conditions ? a.conditions + '\n' : ''}[Rejected — DEMO ONLY] Reason: ${reason}` : a.conditions,
    });
    setRejectionReason('');
  };

  const tabs: { key: Tab; label: string; icon: typeof FileText }[] = [
    { key: 'document', label: 'Document', icon: FileText },
    { key: 'confirmation', label: 'Confirmation', icon: Users },
    { key: 'receipt', label: 'Proof Receipt', icon: BadgeCheck },
  ];

  return (
    <div className="animate-fade-up space-y-6">
      {/* Header */}
      <div className="print-hidden flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="btn-secondary px-3" aria-label="Back to agreements">
            <ArrowLeft size={17} />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-serif text-2xl text-white">{a.service || 'Untitled agreement'}</h1>
              <StatusBadge status={a.status} />
            </div>
            <p className="mt-0.5 font-mono text-xs text-slate-500">{a.referenceId} · created {formatDateTime(a.createdAt)}</p>
          </div>
        </div>
        {editing ? (
          <div className="flex items-center gap-2">
            <button onClick={() => setEditing(false)} className="btn-secondary">
              <X size={15} /> Cancel
            </button>
            <button onClick={saveEdit} className="btn-primary">
              <Save size={15} /> Save changes
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {savedNote && <span className="chip border border-emerald-400/30 bg-emerald-500/10 text-emerald-300 animate-fade-in">Saved</span>}
            <button onClick={startEdit} className="btn-secondary">
              <Pencil size={15} /> Edit details
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="print-hidden flex gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[13px] font-semibold transition-all ${
              tab === key ? 'bg-gradient-to-r from-electric-600/30 to-violet-600/25 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon size={15} />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      {savedNote && tab !== 'document' && (
        <span className="print-hidden chip border border-emerald-400/30 bg-emerald-500/10 text-emerald-300 animate-fade-in">Saved</span>
      )}

      {/* Document tab */}
      {tab === 'document' && (
        <div className="glass p-6 sm:p-8">
          <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
            <h2 className="font-serif text-lg text-white">Agreement Record</h2>
            <span className="text-[11px] text-slate-500">Recorded {formatDateTime(a.createdAt)}</span>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="First Party (needs the work)" value={editing ? draft.firstParty : a.firstParty} onChange={(v) => setDraft({ ...draft, firstParty: v })} editing={editing} placeholder="e.g. Ravi" />
            <Field label="Second Party (provides the service)" value={editing ? draft.secondParty : a.secondParty} onChange={(v) => setDraft({ ...draft, secondParty: v })} editing={editing} placeholder="e.g. Kumar" />
          </div>
          <div className="mt-6">
            <Field label="Service / Work Description" value={editing ? draft.service : a.service} onChange={(v) => setDraft({ ...draft, service: v })} editing={editing} placeholder="e.g. Electrical repair work" />
          </div>

          <div className="mt-8">
            <p className="label-text mb-3 flex items-center gap-2"><span className="h-1 w-6 rounded-full bg-gradient-to-r from-electric-400 to-violet-400" /> Payment</p>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <p className="label-text">Total Amount</p>
                {editing ? (
                  <input value={draft.totalAmount} onChange={(e) => setDraft({ ...draft, totalAmount: e.target.value.replace(/[^\d]/g, '') })} className="input-field mt-1.5" placeholder="2000" inputMode="numeric" />
                ) : (
                  <p className="mt-1 font-mono text-lg font-bold text-white">{formatCurrency(a.totalAmount)}</p>
                )}
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <p className="label-text">Advance Paid</p>
                {editing ? (
                  <input value={draft.advance} onChange={(e) => setDraft({ ...draft, advance: e.target.value.replace(/[^\d]/g, '') })} className="input-field mt-1.5" placeholder="500" inputMode="numeric" />
                ) : (
                  <p className="mt-1 font-mono text-lg font-bold text-emerald-300">{formatCurrency(a.advance)}</p>
                )}
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <p className="label-text">Remaining</p>
                {editing ? (
                  <input value={draft.remaining} onChange={(e) => setDraft({ ...draft, remaining: e.target.value.replace(/[^\d]/g, '') })} className="input-field mt-1.5" placeholder="1500" inputMode="numeric" />
                ) : (
                  <p className="mt-1 font-mono text-lg font-bold text-amber-300">{formatCurrency(a.remaining)}</p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <Field label="Start Date" value={editing ? draft.startDate : a.startDate} onChange={(v) => setDraft({ ...draft, startDate: v })} editing={editing} placeholder="YYYY-MM-DD" />
            <Field label="Deadline" value={editing ? draft.deadline : a.deadline} onChange={(v) => setDraft({ ...draft, deadline: v })} editing={editing} placeholder="YYYY-MM-DD" />
          </div>

          <div className="mt-8 space-y-6">
            <Field label="First Party Responsibilities" value={editing ? draft.firstPartyResponsibilities : a.firstPartyResponsibilities} onChange={(v) => setDraft({ ...draft, firstPartyResponsibilities: v })} editing={editing} textarea placeholder="e.g. Provide materials" />
            <Field label="Second Party Responsibilities" value={editing ? draft.secondPartyResponsibilities : a.secondPartyResponsibilities} onChange={(v) => setDraft({ ...draft, secondPartyResponsibilities: v })} editing={editing} textarea placeholder="e.g. Complete wiring safely with own tools" />
            <Field label="Additional Conditions" value={editing ? draft.conditions : a.conditions} onChange={(v) => setDraft({ ...draft, conditions: v })} editing={editing} textarea placeholder="e.g. Balance paid only after work is checked" />
          </div>

          {/* Original words */}
          <details className="mt-8 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wider text-slate-400">
              Original recorded words
            </summary>
            <p className="mt-3 font-mono text-[13px] leading-relaxed text-slate-400">{a.transcript || '—'}</p>
          </details>

          {editing && (
            <div className="mt-6 flex flex-wrap gap-3 border-t border-white/10 pt-6">
              <button onClick={() => onUpdate({ ...draft, status: 'draft', updatedAt: new Date().toISOString() })} className="btn-secondary">
                <Edit3 size={15} /> Save as draft
              </button>
              <button
                onClick={() => {
                  const updated: Agreement = { ...draft, updatedAt: new Date().toISOString() };
                  if (updated.status === 'draft') updated.status = 'awaiting_first';
                  onUpdate(updated);
                  setEditing(false);
                }}
                className="btn-primary"
              >
                <Send size={15} /> Proceed to confirmation
              </button>
            </div>
          )}
        </div>
      )}

      {/* Confirmation tab */}
      {tab === 'confirmation' && (
        <div className="space-y-6">
          <div className="glass flex items-start gap-3 p-4">
            <ShieldCheck size={18} className="mt-0.5 shrink-0 text-amber-400" />
            <p className="text-[13px] leading-relaxed text-slate-300">
              This prototype cannot contact real people. The confirmation buttons below are simulated and clearly
              labelled <strong className="text-amber-300">DEMO ONLY</strong> — no real person has verified or signed anything.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {(['first', 'second'] as const).map((party) => {
              const name = party === 'first' ? a.firstParty || 'First Party' : a.secondParty || 'Second Party';
              const done = party === 'first' ? a.firstPartyConfirmed : a.secondPartyConfirmed;
              return (
                <div key={party} className="glass p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${party === 'first' ? 'bg-electric-500/15 text-electric-400' : 'bg-violet-500/15 text-violet-400'}`}>
                        <Users size={19} />
                      </div>
                      <div>
                        <p className="label-text">{party === 'first' ? 'First Party' : 'Second Party'}</p>
                        <p className="font-semibold text-white">{name}</p>
                      </div>
                    </div>
                    {done ? (
                      <span className="chip border border-emerald-400/30 bg-emerald-500/10 text-emerald-300">
                        <CheckCircle2 size={12} /> Confirmed
                      </span>
                    ) : (
                      <span className="chip border border-white/15 bg-white/5 text-slate-400">
                        <Clock size={12} /> Waiting
                      </span>
                    )}
                  </div>
                  <p className="mt-4 text-[13px] leading-relaxed text-slate-400">
                    {party === 'first'
                      ? `${name} agrees to the recorded service, payment and deadline shown in the document.`
                      : `${name} agrees to complete the recorded work under the terms shown in the document.`}
                  </p>
                  {done ? (
                    <div className="mt-4 rounded-lg border border-emerald-400/20 bg-emerald-500/[0.07] p-3 text-xs text-emerald-200">
                      Confirmed in demo — recorded {formatDateTime(a.updatedAt)}
                    </div>
                  ) : a.status === 'rejected' ? (
                    <button disabled className="btn-secondary mt-4 w-full opacity-50">
                      <Ban size={15} /> Agreement rejected
                    </button>
                  ) : (
                    <button onClick={() => confirmAs(party)} className="btn-primary mt-4 w-full">
                      <CheckCircle2 size={16} /> Simulate confirmation
                      <DemoBadge />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {a.status !== 'rejected' && a.status !== 'confirmed' && (
            <div className="glass p-6">
              <p className="label-text">Reject this agreement (demo)</p>
              <div className="mt-3 flex gap-2">
                <input
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="input-field flex-1"
                  placeholder="Optional reason — e.g. payment terms changed"
                />
                <button onClick={reject} className="btn-secondary shrink-0 border-rose-400/30 text-rose-300 hover:bg-rose-500/10">
                  <Ban size={15} /> Reject
                </button>
              </div>
            </div>
          )}

          {a.status === 'confirmed' && (
            <div className="glass border-emerald-400/25 bg-emerald-500/[0.06] p-6 text-center">
              <CheckCircle2 size={28} className="mx-auto text-emerald-400" />
              <h3 className="mt-2 font-serif text-xl text-white">Both parties confirmed — DEMO ONLY</h3>
              <p className="mt-1 text-sm text-slate-400">Open the Proof Receipt tab to print or download the record.</p>
              <button onClick={() => setTab('receipt')} className="btn-primary mt-4">
                <BadgeCheck size={16} /> View Proof Receipt
              </button>
            </div>
          )}
        </div>
      )}

      {/* Receipt tab */}
      {tab === 'receipt' && <Receipt agreement={a} />}
    </div>
  );
}
