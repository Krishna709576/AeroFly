
import React from 'react';
import type { Notification } from '../types';
import { BellIcon, XIcon, TrashIcon } from './icons';
import { useLocalization } from '../i18n/LanguageProvider';
import { useAppData } from '../hooks/useAppData';

interface NotificationsPanelProps {
  notifications: Notification[];
  onClose: () => void;
}

// Function to format time ago
const timeAgo = (date: string) => {
    const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
    if (seconds < 5) return "Just now";
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + "y ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + "mo ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + "d ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + "h ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + "m ago";
    return Math.floor(seconds) + "s ago";
};

export const NotificationsPanel: React.FC<NotificationsPanelProps> = ({ notifications, onClose }) => {
  const { t } = useLocalization();
  const { clearNotifications } = useAppData();

  return (
    <div className="absolute top-14 right-0 w-80 sm:w-96 bg-surface rounded-lg shadow-lg border z-20 origin-top-right animate-scale-in">
      <div className="flex justify-between items-center p-4 border-b">
        <h3 className="font-semibold text-textPrimary flex items-center">
          <BellIcon className="w-5 h-5 mr-2" />
          {t('notifications')}
        </h3>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <XIcon className="w-5 h-5" />
        </button>
      </div>
      <div className="max-h-96 overflow-y-auto">
        {notifications.length === 0 ? (
          <p className="text-center text-textSecondary p-8">{t('noNotifications')}</p>
        ) : (
          <ul>
            {notifications.map(n => (
              <li key={n.id} className={`p-4 border-b last:border-b-0 transition-colors ${!n.read ? 'bg-primary/5' : 'hover:bg-gray-50'}`}>
                <p className="text-sm text-textPrimary">{n.message}</p>
                <p className="text-xs text-textSecondary mt-1">{timeAgo(n.timestamp)}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
       {notifications.length > 0 && (
          <div className="p-2 border-t">
            <button
              onClick={clearNotifications}
              className="w-full flex items-center justify-center space-x-2 text-center text-sm font-medium py-2 text-red-500 hover:bg-red-50 rounded-md transition-colors"
            >
              <TrashIcon className="w-4 h-4" />
              <span>{t('clearAll')}</span>
            </button>
          </div>
      )}
    </div>
  );
};
