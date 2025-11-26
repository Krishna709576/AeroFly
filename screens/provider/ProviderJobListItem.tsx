
import React from 'react';
import type { Booking } from '../../types';
import { useAppData } from '../../hooks/useAppData';
import { ChevronRightIcon, UsersIcon, LeafIcon, CalendarIcon, TractorIcon } from '../../components/icons';
import { STATUS_COLORS } from '../../constants';
import { BookingStatus } from '../../types';

interface ProviderJobListItemProps {
    booking: Booking;
    onClick: () => void;
}

export const ProviderJobListItem: React.FC<ProviderJobListItemProps> = ({ booking, onClick }) => {
    const { getFarmerById } = useAppData();
    const farmer = getFarmerById(booking.farmerId);

    if (!farmer) return null;

    return (
        <div
            onClick={onClick}
            className="p-4 hover:bg-slate-50 cursor-pointer flex items-center space-x-4 transition-colors duration-150"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onClick()}
        >
            {farmer.profilePicture ? (
                <img src={farmer.profilePicture} alt={farmer.name} className="w-12 h-12 rounded-full object-cover flex-shrink-0" />
            ) : (
                <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <UsersIcon className="w-6 h-6 text-gray-400" />
                </div>
            )}
            
            <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start">
                    <div>
                        <p className="font-bold text-textPrimary truncate">{farmer.name}</p>
                        <div className="flex items-center space-x-3 text-sm text-textSecondary mt-1">
                            <span className="flex items-center"><LeafIcon className="w-4 h-4 mr-1 text-primary/70"/>{booking.acres} Acres</span>
                            <span className="flex items-center"><TractorIcon className="w-4 h-4 mr-1 text-primary/70"/>{booking.crop || 'Rice'}</span>
                        </div>
                         <div className="text-xs text-textSecondary mt-1 flex items-center">
                            <CalendarIcon className="w-3 h-3 mr-1 text-textSecondary"/>
                            {new Date(booking.preferredSprayDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </div>
                    </div>
                    <span className={`flex-shrink-0 ml-2 px-2.5 py-1 text-xs font-semibold rounded-full ${STATUS_COLORS[booking.status]}`}>
                        {booking.status}
                    </span>
                </div>
            </div>

            <ChevronRightIcon className="h-5 w-5 text-gray-400 flex-shrink-0" />
        </div>
    );
};