import { useCallback, useEffect, useState } from 'react';
import type { Agreement } from '@/lib/types';
import { loadAgreements, saveAgreements } from '@/lib/storage';
import { Sidebar, type ViewKey } from '@/components/Sidebar';
import { Dashboard } from '@/pages/Dashboard';
import { CreateFlow } from '@/pages/CreateFlow';
import { AgreementsList } from '@/pages/AgreementsList';
import { AgreementDetail } from '@/pages/AgreementDetail';
import { HowItWorks } from '@/pages/HowItWorks';

export default function App() {
  const [agreements, setAgreements] = useState<Agreement[]>([]);
  const [view, setView] = useState<ViewKey>('dashboard');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    setAgreements(loadAgreements());
  }, []);

  const persist = useCallback((list: Agreement[]) => {
    setAgreements(list);
    saveAgreements(list);
  }, []);

  const handleCreate = (a: Agreement) => {
    persist([a, ...agreements]);
    setSelectedId(a.id);
    setView('agreements');
  };

  const handleUpdate = (updated: Agreement) => {
    persist(agreements.map((a) => (a.id === updated.id ? updated : a)));
  };

  const openAgreement = (id: string) => {
    setSelectedId(id);
    setView('agreements');
  };

  const navigate = (v: ViewKey) => {
    if (v !== 'agreements') setSelectedId(null);
    setView(v);
  };

  const selected = agreements.find((a) => a.id === selectedId) || null;
  const draftCount = agreements.filter((a) => a.status === 'draft').length;

  return (
    <div className="min-h-screen">
      <Sidebar view={view} onNavigate={navigate} draftCount={draftCount} />
      <main className="px-4 pb-16 pt-20 sm:px-6 lg:pl-72 lg:pr-8 lg:pt-8">
        <div className="mx-auto max-w-6xl">
          {view === 'dashboard' && (
            <Dashboard agreements={agreements} onCreate={() => navigate('create')} onOpen={openAgreement} />
          )}
          {view === 'create' && <CreateFlow onCreate={handleCreate} />}
          {view === 'agreements' &&
            (selected ? (
              <AgreementDetail
                agreement={agreements.find((a) => a.id === selected.id) || selected}
                onBack={() => { setSelectedId(null); }}
                onUpdate={handleUpdate}
              />
            ) : (
              <AgreementsList agreements={agreements} onCreate={() => navigate('create')} onOpen={openAgreement} />
            ))}
          {view === 'about' && <HowItWorks />}
        </div>
      </main>
    </div>
  );
}
