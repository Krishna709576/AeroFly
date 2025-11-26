
import React from 'react';
import type { Role } from '../../../types';
import { Card, CardContent } from '../../../components/Card';
import { TractorIcon, DroneIcon, ChevronRightIcon } from '../../../components/icons';
import { useLocalization } from '../../../i18n/LanguageProvider';
import { LanguageToggle } from '../../../components/LanguageToggle';

interface RoleSelectionScreenProps {
  onSelectRole: (role: Role) => void;
}

const RoleCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  onClick: () => void;
}> = ({ icon, title, onClick }) => (
  <Card
    onClick={onClick}
    className="cursor-pointer transition-all duration-300 hover:shadow-soft-lg hover:-translate-y-1"
  >
    <CardContent className="flex items-center justify-between p-6">
      <div className="flex items-center space-x-4">
        <div className="p-3 bg-primary/10 rounded-full text-primary">
          {icon}
        </div>
        <h3 className="text-xl font-bold text-textPrimary">{title}</h3>
      </div>
      <ChevronRightIcon className="w-6 h-6 text-textSecondary" />
    </CardContent>
  </Card>
);

export const RoleSelectionScreen: React.FC<RoleSelectionScreenProps> = ({ onSelectRole }) => {
  const { t } = useLocalization();
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="absolute top-4 right-4">
        <LanguageToggle />
      </div>
      <div className="text-center mb-10">
        <DroneIcon className="w-16 h-16 text-primary mx-auto mb-4" />
        <h1 className="text-4xl font-bold text-textPrimary">{t('appName')}</h1>
        <p className="text-lg text-textSecondary mt-2">
          Precision spraying services at your fingertips.
        </p>
      </div>
      <div className="w-full max-w-md space-y-6">
        <h2 className="text-2xl font-semibold text-center text-textPrimary">{t('selectRoleTitle')}</h2>
        <RoleCard
          icon={<TractorIcon className="w-8 h-8" />}
          title={t('imAFarmer')}
          onClick={() => onSelectRole('farmer')}
        />
        <RoleCard
          icon={<DroneIcon className="w-8 h-8" />}
          title={t('imAProvider')}
          onClick={() => onSelectRole('provider')}
        />
      </div>
    </div>
  );
};