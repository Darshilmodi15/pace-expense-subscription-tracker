import React, { Suspense, lazy } from 'react';
import { AppProvider, useApp } from './contexts/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastContainer } from './components/Toast';
import type { LegalDocKey } from './components/LegalModal';

// Lazy-load major views, layout shell, and conditional modals so initial JS stays lean (< 350 kB)
const LandingPage = lazy(() =>
  import('./components/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const Layout = lazy(() =>
  import('./components/Layout').then((m) => ({ default: m.Layout }))
);
const OverviewScreen = lazy(() =>
  import('./components/OverviewScreen').then((m) => ({ default: m.OverviewScreen }))
);
const QuickAddModal = lazy(() =>
  import('./components/QuickAddModal').then((m) => ({ default: m.QuickAddModal }))
);
const SubscriptionModal = lazy(() =>
  import('./components/SubscriptionModal').then((m) => ({ default: m.SubscriptionModal }))
);
const CsvImportModal = lazy(() =>
  import('./components/CsvImportModal').then((m) => ({ default: m.CsvImportModal }))
);
const GlobalSearchModal = lazy(() =>
  import('./components/GlobalSearchModal').then((m) => ({ default: m.GlobalSearchModal }))
);
const AffordabilityModal = lazy(() =>
  import('./components/AffordabilityModal').then((m) => ({ default: m.AffordabilityModal }))
);
const NotificationsDrawer = lazy(() =>
  import('./components/NotificationsDrawer').then((m) => ({ default: m.NotificationsDrawer }))
);
const ProductTour = lazy(() =>
  import('./components/ProductTour').then((m) => ({ default: m.ProductTour }))
);
const DemoShowcaseHub = lazy(() =>
  import('./components/DemoShowcaseHub').then((m) => ({ default: m.DemoShowcaseHub }))
);
const AuthOnboardingModal = lazy(() =>
  import('./components/AuthOnboardingModal').then((m) => ({ default: m.AuthOnboardingModal }))
);
const LegalModal = lazy(() =>
  import('./components/LegalModal').then((m) => ({ default: m.LegalModal }))
);

// Lazy-load secondary screens
const TransactionsScreen = lazy(() =>
  import('./components/TransactionsScreen').then((m) => ({ default: m.TransactionsScreen }))
);
const SubscriptionsScreen = lazy(() =>
  import('./components/SubscriptionsScreen').then((m) => ({ default: m.SubscriptionsScreen }))
);
const BudgetsScreen = lazy(() =>
  import('./components/BudgetsScreen').then((m) => ({ default: m.BudgetsScreen }))
);
const AccountsScreen = lazy(() =>
  import('./components/AccountsScreen').then((m) => ({ default: m.AccountsScreen }))
);
const BillsScreen = lazy(() =>
  import('./components/BillsScreen').then((m) => ({ default: m.BillsScreen }))
);
const SavingsGoalsScreen = lazy(() =>
  import('./components/SavingsGoalsScreen').then((m) => ({ default: m.SavingsGoalsScreen }))
);
const AnalyticsScreen = lazy(() =>
  import('./components/AnalyticsScreen').then((m) => ({ default: m.AnalyticsScreen }))
);
const CalendarScreen = lazy(() =>
  import('./components/CalendarScreen').then((m) => ({ default: m.CalendarScreen }))
);
const ReportsScreen = lazy(() =>
  import('./components/ReportsScreen').then((m) => ({ default: m.ReportsScreen }))
);
const BusinessOverviewScreen = lazy(() =>
  import('./components/BusinessOverviewScreen').then((m) => ({
    default: m.BusinessOverviewScreen,
  }))
);
const BusinessApprovalsScreen = lazy(() =>
  import('./components/BusinessApprovalsScreen').then((m) => ({
    default: m.BusinessApprovalsScreen,
  }))
);
const BusinessInvoicesScreen = lazy(() =>
  import('./components/BusinessInvoicesScreen').then((m) => ({
    default: m.BusinessInvoicesScreen,
  }))
);
const BusinessTeamAuditScreen = lazy(() =>
  import('./components/BusinessTeamAuditScreen').then((m) => ({
    default: m.BusinessTeamAuditScreen,
  }))
);
const SettingsScreen = lazy(() =>
  import('./components/SettingsScreen').then((m) => ({ default: m.SettingsScreen }))
);

const ScreenLoadingFallback: React.FC = () => (
  <div className="space-y-4 animate-pulse p-4" aria-busy="true" aria-label="Loading screen">
    <div className="h-8 w-56 rounded-xl bg-[#E6E4DD] dark:bg-[#1E293B]" />
    <div className="h-40 w-full rounded-2xl bg-[#E6E4DD]/70 dark:bg-[#1E293B]/70" />
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="h-44 rounded-2xl bg-[#E6E4DD]/60 dark:bg-[#1E293B]/60" />
      <div className="h-44 rounded-2xl bg-[#E6E4DD]/60 dark:bg-[#1E293B]/60" />
    </div>
  </div>
);

const FullPageLoadingFallback: React.FC = () => (
  <div
    className="min-h-screen flex items-center justify-center bg-[#F8F7F4] dark:bg-[#090C14]"
    aria-busy="true"
    aria-label="Loading PACE"
  >
    <div className="flex items-center gap-3 text-sm font-medium text-[#525A6B] dark:text-[#94A3B8]">
      <span className="h-3 w-3 rounded-full bg-[#4338CA] dark:bg-[#6366F1] animate-ping" />
      <span>Loading PACE…</span>
    </div>
  </div>
);

const PaceWorkspace: React.FC = () => {
  const {
    activeScreen,
    quickAddOpen,
    subscriptionModalOpen,
    csvModalOpen,
    searchModalOpen,
    affordabilityOpen,
    notificationsOpen,
    tourOpen,
  } = useApp();

  const renderScreen = () => {
    switch (activeScreen) {
      case 'transactions':
        return <TransactionsScreen />;
      case 'subscriptions':
        return <SubscriptionsScreen />;
      case 'budgets':
        return <BudgetsScreen />;
      case 'accounts':
        return <AccountsScreen />;
      case 'bills':
        return <BillsScreen />;
      case 'goals':
        return <SavingsGoalsScreen />;
      case 'analytics':
        return <AnalyticsScreen />;
      case 'calendar':
        return <CalendarScreen />;
      case 'reports':
        return <ReportsScreen />;
      case 'business_overview':
        return <BusinessOverviewScreen />;
      case 'business_approvals':
        return <BusinessApprovalsScreen />;
      case 'business_invoices':
        return <BusinessInvoicesScreen />;
      case 'business_team':
        return <BusinessTeamAuditScreen />;
      case 'settings':
        return <SettingsScreen />;
      case 'overview':
      default:
        return <OverviewScreen />;
    }
  };

  return (
    <Suspense fallback={<FullPageLoadingFallback />}>
      <Layout>
        <Suspense fallback={<ScreenLoadingFallback />}>{renderScreen()}</Suspense>
        <Suspense fallback={null}>
          {quickAddOpen && <QuickAddModal />}
          {subscriptionModalOpen && <SubscriptionModal />}
          {csvModalOpen && <CsvImportModal />}
          {searchModalOpen && <GlobalSearchModal />}
          {affordabilityOpen && <AffordabilityModal />}
          {notificationsOpen && <NotificationsDrawer />}
          {tourOpen && <ProductTour />}
          <DemoShowcaseHub />
        </Suspense>
        <ToastContainer />
      </Layout>
    </Suspense>
  );
};

const PaceRoot: React.FC = () => {
  const { appView, state, completeOnboarding } = useApp();
  const [authModalMode, setAuthModalMode] = React.useState<'signin' | 'signup' | null>(null);
  const [legalDoc, setLegalDoc] = React.useState<LegalDocKey | null>(null);

  if (appView === 'landing') {
    return (
      <Suspense fallback={<FullPageLoadingFallback />}>
        <LandingPage
          onOpenAuth={(mode) => setAuthModalMode(mode)}
          onOpenLegal={(doc) => setLegalDoc(doc)}
        />
        <Suspense fallback={null}>
          {authModalMode !== null && (
            <AuthOnboardingModal
              open={true}
              initialMode={authModalMode}
              currentLanguage={state.preferences.language}
              currentTheme={state.preferences.theme}
              onClose={() => setAuthModalMode(null)}
              onComplete={(opts) => {
                completeOnboarding(opts);
                setAuthModalMode(null);
              }}
            />
          )}
          {legalDoc !== null && (
            <LegalModal
              docKey={legalDoc}
              onClose={() => setLegalDoc(null)}
              onSelectDoc={(key) => setLegalDoc(key)}
            />
          )}
        </Suspense>
        <ToastContainer />
      </Suspense>
    );
  }
  return <PaceWorkspace />;
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <PaceRoot />
      </AppProvider>
    </ErrorBoundary>
  );
}
