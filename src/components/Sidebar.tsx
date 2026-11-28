import { useState } from 'react';
import { FileText, Info, LayoutDashboard, Mic, Menu, ShieldCheck, X } from 'lucide-react';

export type ViewKey = 'dashboard' | 'agreements' | 'create' | 'about';

const NAV: { key: ViewKey; label: string; icon: typeof Mic }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'create', label: 'New Agreement', icon: Mic },
  { key: 'agreements', label: 'My Agreements', icon: FileText },
  { key: 'about', label: 'How It Works', icon: Info },
];

interface SidebarProps {
  view: ViewKey;
  onNavigate: (v: ViewKey) => void;
  draftCount: number;
}

export function Sidebar({ view, onNavigate, draftCount }: SidebarProps) {
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 p-3">
      {NAV.map(({ key, label, icon: Icon }) => {
        const active = view === key;
        return (
          <button
            key={key}
            onClick={() => { onNavigate(key); setOpen(false); }}
            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
              active
                ? 'bg-gradient-to-r from-electric-600/25 to-violet-600/20 text-white shadow-glow'
                : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
            }`}
          >
            <Icon size={18} className={active ? 'text-electric-400' : ''} />
            {label}
            {key === 'agreements' && draftCount > 0 && (
              <span className="ml-auto chip bg-electric-500/20 text-electric-300">{draftCount}</span>
            )}
          </button>
        );
      })}
    </nav>
  );

  const brand = (
    <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-electric-500 to-violet-600 shadow-glow">
        <ShieldCheck size={20} className="text-white" />
      </div>
      <div>
        <p className="text-base font-bold tracking-tight text-white">SolluProof</p>
        <p className="text-[11px] text-slate-400">Every Promise Deserves a Record</p>
      </div>
    </div>
  );

  const footer = (
    <div className="border-t border-white/10 p-4">
      <p className="text-[11px] leading-relaxed text-slate-500">
        Demo prototype. Records are informational and not automatically legally enforceable.
      </p>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="print-hidden fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-white/10 bg-navy-950/80 px-4 py-3 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-electric-500 to-violet-600">
            <ShieldCheck size={16} className="text-white" />
          </div>
          <span className="font-bold text-white">SolluProof</span>
        </div>
        <button onClick={() => setOpen(true)} className="btn-secondary px-3 py-2" aria-label="Open menu">
          <Menu size={18} />
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 flex h-full w-72 flex-col border-r border-white/10 bg-navy-900/95 backdrop-blur-2xl animate-fade-in">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
              <span className="font-bold text-white">Menu</span>
              <button onClick={() => setOpen(false)} className="btn-secondary px-3 py-2" aria-label="Close menu">
                <X size={16} />
              </button>
            </div>
            {nav}
            {footer}
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="print-hidden fixed left-0 top-0 z-30 hidden h-full w-64 flex-col border-r border-white/10 bg-navy-900/60 backdrop-blur-2xl lg:flex">
        {brand}
        {nav}
        <div className="p-4">
          <button
            onClick={() => { onNavigate('create'); }}
            className="btn-primary w-full"
          >
            <Mic size={16} />
            Record Agreement
          </button>
        </div>
        {footer}
      </aside>
    </>
  );
}
