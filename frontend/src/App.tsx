import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { BottomNavigation } from './components/BottomNavigation';
import { Header } from './components/Header';
import { QuickEntryModal } from './components/QuickEntryModal';
import { ToastContainer } from './components/Toast';
import { useSpeechFeedback } from './hooks/useSpeechFeedback';

const HeroSection = lazy(() =>
  import('./components/HeroSection').then((m) => ({ default: m.HeroSection }))
);
const UdhaarBackdrop = lazy(() =>
  import('./components/ui/udhaar-backdrop').then((m) => ({ default: m.UdhaarBackdrop }))
);
import { CustomerDetailPage } from './pages/CustomerDetailPage';
import { CustomersPage } from './pages/CustomersPage';
import { DuesOverviewPage } from './pages/DuesOverviewPage';
import { KhataPage } from './pages/KhataPage';
import { customerService } from './services/customerService';
import { ledgerService } from './services/ledgerService';
import { Customer, LedgerSummary, NavTab, ToastMessage, Transaction } from './types';

export function App() {
  const [enteredDashboard, setEnteredDashboard] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('khata');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [quickEntryOpen, setQuickEntryOpen] = useState(false);

  const [summary, setSummary] = useState<LedgerSummary>({
    totalOutstanding: 0,
    customersOwingCount: 0,
    todayEntriesCount: 0,
  });
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [allCustomers, setAllCustomers] = useState<Customer[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const { speechEnabled, toggleSpeech, speak } = useSpeechFeedback();

  const addToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshLedger = useCallback(async () => {
    const [nextSummary, nextTxns, nextCustomers] = await Promise.all([
      ledgerService.getSummary(),
      ledgerService.getRecentTransactions(12),
      customerService.listCustomers({ sortBy: 'name' }),
    ]);
    setSummary(nextSummary);
    setRecentTransactions(nextTxns);
    setAllCustomers(nextCustomers);
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    refreshLedger();
  }, [refreshLedger]);

  const handleSelectTab = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileDetailOpen(false);
  };

  const handleOpenCustomer = (customerId: string) => {
    setSelectedCustomerId(customerId);
    setActiveTab('customers');
    setMobileDetailOpen(true);
  };

  if (!enteredDashboard) {
    return (
      <Suspense fallback={<div className="min-h-dvh bg-[#050507]" />}>
        <HeroSection onEnterDashboard={() => setEnteredDashboard(true)} />
      </Suspense>
    );
  }

  return (
    <div className="app-shell relative">
      <Suspense fallback={null}>
        <UdhaarBackdrop />
      </Suspense>
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        customersOwingCount={summary.customersOwingCount}
        speechEnabled={speechEnabled}
        onToggleSpeech={toggleSpeech}
        onOpenQuickEntry={() => setQuickEntryOpen(true)}
        onBackToHero={() => setEnteredDashboard(false)}
      />

      <div className="app-body">
        <main className="app-main">
          {summary.isDemo && <div role="status" className="field-label" style={{padding: "12px", border: "1px solid currentColor", marginBottom: "12px"}}>Backend unavailable. Showing read-only demo data. No entries can be saved until the connection returns.</div>}
          {mobileDetailOpen && selectedCustomerId && (
            <div className="md:hidden">
              <CustomerDetailPage
                customerId={selectedCustomerId}
                onBack={() => setMobileDetailOpen(false)}
                onLedgerUpdated={refreshLedger}
                onToast={addToast}
              />
            </div>
          )}

          <div className={mobileDetailOpen && selectedCustomerId ? 'hidden md:block md:h-full' : 'md:h-full'}>
            {activeTab === 'khata' && (
              <KhataPage
                summary={summary}
                recentTransactions={recentTransactions}
                onLedgerUpdated={refreshLedger}
                onSelectCustomer={handleOpenCustomer}
                onViewAllCustomers={() => handleSelectTab('customers')}
                onToast={addToast}
                onSpeak={speak}
              />
            )}

            {activeTab === 'customers' && (
              <CustomersPage
                summary={summary}
                refreshKey={refreshKey}
                selectedCustomerId={selectedCustomerId}
                onSelectCustomer={handleOpenCustomer}
                onBackToList={() => setMobileDetailOpen(false)}
                onLedgerUpdated={refreshLedger}
                onToast={addToast}
              />
            )}

            {activeTab === 'overview' && (
              <DuesOverviewPage
                summary={summary}
                recentTransactions={recentTransactions}
                refreshKey={refreshKey}
                onSelectCustomer={handleOpenCustomer}
                onGoToVoice={() => handleSelectTab('khata')}
              />
            )}
          </div>
        </main>
      </div>

      <BottomNavigation activeTab={activeTab} onSelectTab={handleSelectTab} />
      <QuickEntryModal
        open={quickEntryOpen}
        customers={allCustomers}
        onClose={() => setQuickEntryOpen(false)}
        onSuccess={refreshLedger}
        onToast={addToast}
      />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
