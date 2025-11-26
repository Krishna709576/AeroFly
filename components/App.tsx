
import React from 'react';
import { FarmerDashboard } from '../screens/farmer/FarmerDashboard';
import { ProviderDashboard } from '../ProviderDashboard';
import { Header } from './Header';
import { AppDataProvider, useAppData } from '../hooks/useAppData';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { RoleSelectionScreen } from '../screens/provider/shared/RoleSelectionScreen';

const AppContent: React.FC = () => {
  const { role, selectRole } = useAppData();

  if (!role) {
    return <RoleSelectionScreen onSelectRole={selectRole} />;
  }

  return (
    <div className="min-h-screen bg-background font-sans text-textPrimary">
      <Header />
      <main className="p-4 sm:p-6 lg:p-8">
        {role === 'provider' ? <ProviderDashboard /> : <FarmerDashboard />}
      </main>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <LanguageProvider>
      <AppDataProvider>
        <AppContent />
      </AppDataProvider>
    </LanguageProvider>
  );
};

export default App;
