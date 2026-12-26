import React from 'react';
import { AppProvider, useApp } from './contexts/AppContext';
import { LandingPage } from './components/LandingPage';
import { Layout } from './components/Layout';
import { OverviewScreen } from './components/OverviewScreen';
import { TransactionsScreen } from './components/TransactionsScreen';
import { SubscriptionsScreen } from './components/SubscriptionsScreen';
import { BudgetsScreen } from './components/BudgetsScreen';
import { AccountsScreen } from './components/AccountsScreen';
import { BillsScreen } from './components/BillsScreen';
import { SavingsGoalsScreen } from './components/SavingsGoalsScreen';
import { AnalyticsScreen } from './components/AnalyticsScreen';
import { CalendarScreen } from './components/CalendarScreen';
import { ReportsScreen } from './components/ReportsScreen';
import { BusinessOverviewScreen } from './components/BusinessOverviewScreen';
import { BusinessApprovalsScreen } from './components/BusinessApprovalsScreen';
import { BusinessInvoicesScreen } from './components/BusinessInvoicesScreen';
import { BusinessTeamAuditScreen } from './components/BusinessTeamAuditScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { QuickAddModal } from './components/QuickAddModal';
import { SubscriptionModal } from './components/SubscriptionModal';
import { CsvImportModal } from './components/CsvImportModal';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { ToastContainer } from './components/Toast';

const PaceWorkspace: React.FC = () => {
  const { activeScreen } = useApp();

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
    <Layout>
      {renderScreen()}
      <QuickAddModal />
      <SubscriptionModal />
      <CsvImportModal />
      <GlobalSearchModal />
      <NotificationsDrawer />
      <ToastContainer />
    </Layout>
  );
};

const PaceRoot: React.FC = () => {
  const { appView } = useApp();
  if (appView === 'landing') {
    return (
      <>
        <LandingPage />
        <ToastContainer />
      </>
    );
  }
  return <PaceWorkspace />;
};

export default function App() {
  return (
    <AppProvider>
      <PaceRoot />
    </AppProvider>
  );
}
