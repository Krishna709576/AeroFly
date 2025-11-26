
import React, { useState } from 'react';
import { DroneIcon, BellIcon, TractorIcon, UsersIcon } from './icons';
import { useAppData } from '../hooks/useAppData';
import { NotificationsPanel } from './NotificationsPanel';
import { useLocalization } from '../i18n/LanguageProvider';
import { Button } from './Button';
import { LanguageToggle } from './LanguageToggle';

export const Header: React.FC = () => {
  const { role, farmer, notifications, markNotificationsAsRead, selectRole } = useAppData();
  const { t } = useLocalization();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  
  const isFarmer = role === 'farmer';

  const farmerNotifications = isFarmer && farmer ? notifications.filter(n => n.farmerId === farmer.id) : [];
  const unreadCount = farmerNotifications.filter(n => !n.read).length;

  const toggleNotifications = () => {
      const currentlyOpen = isNotificationsOpen;
      setIsNotificationsOpen(!currentlyOpen);
      if (!currentlyOpen && unreadCount > 0) {
          markNotificationsAsRead();
      }
  }
  
  const handleSwitchRole = () => {
      selectRole(null);
  }

  return (
    <header className="bg-surface/80 backdrop-blur-sm shadow-soft sticky top-0 z-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-2">
            <DroneIcon className="h-8 w-8 text-secondary" />
            <h1 className="text-xl sm:text-2xl font-bold text-textPrimary">{t('appName')}</h1>
          </div>
          <div className="flex items-center">
            <div className="flex items-center space-x-4">
              <LanguageToggle />
              {isFarmer && (
                <div className="relative">
                    <button onClick={toggleNotifications} className="p-2 rounded-full hover:bg-slate-700 relative">
                      <BellIcon className="h-6 w-6 text-slate-300" />
                      {unreadCount > 0 && (
                        <span className="absolute top-1 right-1 flex h-4 w-4">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500 text-white text-xs items-center justify-center">
                            {unreadCount}
                          </span>
                        </span>
                      )}
                    </button>
                    {isNotificationsOpen && (
                      <NotificationsPanel notifications={farmerNotifications} onClose={() => setIsNotificationsOpen(false)} />
                    )}
                </div>
              )}
            </div>
            
            <div className="flex items-center space-x-2 ml-4">
                <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full text-sm font-medium bg-slate-700 text-slate-200">
                    {isFarmer ? <TractorIcon className="h-5 w-5 text-accent" /> : <DroneIcon className="h-5 w-5 text-secondary" />}
                    <span>{isFarmer ? t('farmer') : t('provider')} Portal</span>
                </div>
                <Button onClick={handleSwitchRole} variant="neutral" size="sm" leftIcon={<UsersIcon className="w-4 h-4" />}>
                    {t('switchRole')}
                </Button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
