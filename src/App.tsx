import React from 'react';
import { AppProvider, useApp } from './contexts/AppContext';
import { Layout } from './components/Layout';
import { OverviewScreen } from './components/OverviewScreen';
import { TransactionsScreen } from './components/TransactionsScreen';
import { SubscriptionsScreen } from './components/SubscriptionsScreen';
import { BudgetsScreen } from './components/BudgetsScreen';
import { AnalyticsScreen } from './components/AnalyticsScreen';
import { CalendarScreen } from './components/CalendarScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { QuickAddModal } from './components/QuickAddModal';
import { SubscriptionModal } from './components/SubscriptionModal';
import { CsvImportModal } from './components/CsvImportModal';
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
      case 'analytics':
        return <AnalyticsScreen />;
      case 'calendar':
        return <CalendarScreen />;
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
      <ToastContainer />
    </Layout>
  );
};

export default function App() {
  return (
    <AppProvider>
      <PaceWorkspace />
    </AppProvider>
  );
}
