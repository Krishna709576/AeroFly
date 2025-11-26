import React from 'react';
import type { Booking } from '../../types';
import { Card } from '../../components/Card';
import { STATUS_COLORS } from '../../constants';
import { RupeeIcon, LeafIcon, CheckIcon, LoaderIcon, XIcon, ClockIcon, StarIcon, MapPinIcon } from '../../components/icons';
import { useLocalization } from '../../i18n/LanguageProvider';
import { BookingStatus } from '../../types';
import { StatusTracker } from './StatusTracker';

interface BookingListItemProps {
    booking: Booking;
    onClick: () => void;
}

const getStatusIcon = (status: BookingStatus) => {
    switch (status) {
        case BookingStatus.Completed:
            return <CheckIcon className="h-4 w-4" />;
        case BookingStatus.Cancelled:
            return <XIcon className="h-4 w-4" />;
        case BookingStatus.Accepted:
        case BookingStatus.InProgress:
        case BookingStatus.EnRoute:
            return <LoaderIcon className="h-4 w-4 animate-spin" />;
        default:
            return <ClockIcon className="h-4 w-4" />;
    }
}

export const BookingListItem: React.FC<BookingListItemProps> = ({ booking, onClick }) => {
    const { t, language } = useLocalization();

    const bookingDate = new Date(booking.bookingDate).toLocaleDateString(language === 'te' ? 'te-IN' : 'en-IN');

    return (
        <Card onClick={onClick} className="cursor-pointer hover:shadow-soft-lg hover:-translate-y-1 transition-transform duration-300">
            <div className="p-5">
                <div className="flex justify-between items-start">
                    <div className="flex-1">
                        <p className="font-bold text-lg text-textPrimary">{t('acresSpraying', { acres: booking.acres })}</p>
                        <p className="text-sm text-textSecondary">{t('bookedOn', { date: bookingDate })}</p>
                    </div>
                    <div className={`flex items-center px-2.5 py-1 text-xs font-bold rounded-full ${STATUS_COLORS[booking.status]}`}>
                        {getStatusIcon(booking.status)}
                        <span className="ml-1.5">{t(booking.status)}</span>
                    </div>
                </div>

                <div className="flex items-center space-x-6 text-sm mt-4">
                     <div className="flex items-center text-textSecondary">
                        <LeafIcon className="w-5 h-5 mr-2 text-primary" />
                        <span className="font-medium text-textPrimary">{booking.acres} {t('acres')}</span>
                    </div>
                     <div className="flex items-center text-textSecondary">
                        <RupeeIcon className="w-5 h-5 mr-2 text-primary" />
                        <span className="font-medium text-textPrimary">₹{booking.cost.toLocaleString('en-IN')}</span>
                    </div>
                    {booking.mapArea ? (
                        <div className="flex items-center text-green-600" title="Farm area has been mapped">
                            <MapPinIcon className="w-4 h-4 mr-1"/>
                            <span className="font-medium text-xs">Mapped</span>
                        </div>
                    ) : (
                         <div className="flex items-center text-gray-400" title="Map selection was skipped">
                            <MapPinIcon className="w-4 h-4 mr-1"/>
                            <span className="font-medium text-xs">Not Mapped</span>
                        </div>
                    )}
                    {booking.rating && (
                        <div className="flex items-center text-amber-500">
                            <StarIcon className="w-4 h-4 mr-1" fill="currentColor" />
                            <span className="font-medium text-xs">{booking.rating}/5</span>
                        </div>
                    )}
                </div>
            </div>
            <StatusTracker status={booking.status} />
        </Card>
    );
};