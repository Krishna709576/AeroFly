
import React, { useMemo } from 'react';
import { Modal } from '../../components/Modal';
import type { Booking, User } from '../../types';
import { BookingStatus } from '../../types';
import { useAppData } from '../../hooks/useAppData';
import { StarIcon, RupeeIcon, LeafIcon, UsersIcon, CalendarIcon } from '../../components/icons';
import { EmptyState } from '../../components/EmptyState';
import { useLocalization } from '../../i18n/LanguageProvider';

type StatType = 'earnings' | 'rating' | 'acres' | 'farmers' | null;

interface StatsDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  statType: StatType;
  bookings: Booking[];
}

const StatHeader: React.FC<{ title: string; value: string | number; icon: React.ReactNode }> = ({ title, value, icon }) => (
    <div className="p-4 bg-slate-50 rounded-lg mb-4 flex justify-between items-center sticky top-0 z-10 border-b">
        <h3 className="text-lg font-bold text-textPrimary flex items-center">{icon}<span className="ml-2">{title}</span></h3>
        <p className="text-2xl font-bold text-primary">{value}</p>
    </div>
);

const renderStars = (rating: number) => (
    <div className="flex items-center space-x-1">
        {[...Array(rating)].map((_, i) => <StarIcon key={`filled-${i}`} className="w-4 h-4 text-yellow-400" fill="currentColor" />)}
        {[...Array(5 - rating)].map((_, i) => <StarIcon key={`empty-${i}`} className="w-4 h-4 text-gray-300" />)}
    </div>
);

const EarningsView: React.FC<{ bookings: Booking[], getFarmerById: (id: string) => User | undefined }> = ({ bookings, getFarmerById }) => {
    const completedBookings = bookings.filter(b => b.status === BookingStatus.Completed);
    const total = completedBookings.reduce((sum, b) => sum + b.cost, 0);

    return (
        <div>
            <StatHeader title="Total Earnings" value={`₹${total.toLocaleString('en-IN')}`} icon={<RupeeIcon className="w-6 h-6 text-secondary"/>} />
            {completedBookings.length === 0 ? <p className="text-center text-gray-500 py-4">No completed jobs yet.</p> : (
                <ul className="space-y-2">
                    {completedBookings.map((b, index) => {
                        const farmer = getFarmerById(b.farmerId);
                        return (
                            <li key={b.id} className={`p-3 rounded-lg flex justify-between items-center ${index % 2 === 0 ? 'bg-slate-50' : 'bg-white'}`}>
                                <div>
                                    <p className="font-semibold">{farmer?.name || 'Unknown Farmer'}</p>
                                    <p className="text-sm text-gray-500">{new Date(b.sprayDate || b.bookingDate).toLocaleDateString('en-IN')}</p>
                                </div>
                                <p className="font-bold text-green-600">+ ₹{b.cost.toLocaleString('en-IN')}</p>
                            </li>
                        )
                    })}
                </ul>
            )}
        </div>
    );
};

const RatingsView: React.FC<{ bookings: Booking[], getFarmerById: (id: string) => User | undefined }> = ({ bookings, getFarmerById }) => {
    const ratedBookings = bookings.filter(b => b.status === BookingStatus.Completed && b.rating);
    const totalRating = ratedBookings.reduce((sum, j) => sum + j.rating!, 0);
    const avgRating = ratedBookings.length > 0 ? (totalRating / ratedBookings.length).toFixed(1) : 'N/A';

    return (
        <div>
            <StatHeader title="Average Rating" value={avgRating} icon={<StarIcon className="w-6 h-6 text-amber-500"/>} />
             {ratedBookings.length === 0 ? <p className="text-center text-gray-500 py-4">No rated jobs yet.</p> : (
                <ul className="space-y-3">
                    {ratedBookings.map(b => {
                        const farmer = getFarmerById(b.farmerId);
                        return (
                            <li key={b.id} className="p-3 rounded-lg border bg-white">
                                <div className="flex justify-between items-center mb-2">
                                    <p className="font-semibold">{farmer?.name}</p>
                                    {b.rating && renderStars(b.rating)}
                                </div>
                                {b.review && <p className="text-sm text-gray-600 italic bg-slate-50 p-2 rounded">"{b.review}"</p>}
                            </li>
                        )
                    })}
                </ul>
            )}
        </div>
    );
};

const AcresView: React.FC<{ bookings: Booking[], getFarmerById: (id: string) => User | undefined }> = ({ bookings, getFarmerById }) => {
    const completedBookings = bookings.filter(b => b.status === BookingStatus.Completed);
    const total = completedBookings.reduce((sum, b) => sum + b.acres, 0);

    return (
        <div>
            <StatHeader title="Total Acres Sprayed" value={total} icon={<LeafIcon className="w-6 h-6 text-green-600"/>} />
            {completedBookings.length === 0 ? <p className="text-center text-gray-500 py-4">No completed jobs yet.</p> : (
                 <ul className="space-y-2">
                    {completedBookings.map((b, index) => {
                        const farmer = getFarmerById(b.farmerId);
                        return (
                            <li key={b.id} className={`p-3 rounded-lg flex justify-between items-center ${index % 2 === 0 ? 'bg-slate-50' : 'bg-white'}`}>
                                <div>
                                    <p className="font-semibold">{farmer?.name}</p>
                                    <p className="text-sm text-gray-500">{new Date(b.sprayDate || b.bookingDate).toLocaleDateString('en-IN')}</p>
                                </div>
                                <p className="font-bold text-primary">{b.acres} acres</p>
                            </li>
                        )
                    })}
                </ul>
            )}
        </div>
    );
};

const FarmersView: React.FC<{ bookings: Booking[], getFarmerById: (id: string) => User | undefined }> = ({ bookings, getFarmerById }) => {
    const farmersData = useMemo(() => {
        const completedBookings = bookings.filter(b => b.status === BookingStatus.Completed);
        const map = new Map<string, { farmer: User, jobCount: number }>();
        completedBookings.forEach(b => {
            if (!map.has(b.farmerId)) {
                const farmer = getFarmerById(b.farmerId);
                if (farmer) {
                    map.set(b.farmerId, { farmer, jobCount: 0 });
                }
            }
            if(map.has(b.farmerId)){
                map.get(b.farmerId)!.jobCount++;
            }
        });
        return Array.from(map.values()).sort((a, b) => b.jobCount - a.jobCount);
    }, [bookings, getFarmerById]);

    return (
         <div>
            <StatHeader title="Unique Farmers Served" value={farmersData.length} icon={<UsersIcon className="w-6 h-6 text-primary"/>} />
            {farmersData.length === 0 ? <p className="text-center text-gray-500 py-4">No farmers served yet.</p> : (
                <ul className="space-y-2">
                    {farmersData.map(({ farmer, jobCount }, index) => (
                        <li key={farmer.id} className={`p-3 rounded-lg flex justify-between items-center ${index % 2 === 0 ? 'bg-slate-50' : 'bg-white'}`}>
                            <div className="flex items-center space-x-3">
                                {farmer.profilePicture ? (
                                    <img src={farmer.profilePicture} alt={farmer.name} className="w-10 h-10 rounded-full object-cover" />
                                ) : (
                                    <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                                        <UsersIcon className="w-6 h-6 text-gray-500"/>
                                    </div>
                                )}
                                <p className="font-semibold">{farmer.name}</p>
                            </div>
                            <p className="font-semibold text-gray-600">{jobCount} {jobCount > 1 ? 'jobs' : 'job'}</p>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};


export const StatsDetailModal: React.FC<StatsDetailModalProps> = ({ isOpen, onClose, statType, bookings }) => {
    const { getFarmerById } = useAppData();
    const { t } = useLocalization();

    const titleMap: Record<string, string> = {
        earnings: "Earnings History",
        rating: "Rating Details",
        acres: "Acres Sprayed History",
        farmers: "Farmers Served",
    };

    const renderContent = () => {
        switch (statType) {
            case 'earnings': return <EarningsView bookings={bookings} getFarmerById={getFarmerById} />;
            case 'rating': return <RatingsView bookings={bookings} getFarmerById={getFarmerById} />;
            case 'acres': return <AcresView bookings={bookings} getFarmerById={getFarmerById} />;
            case 'farmers': return <FarmersView bookings={bookings} getFarmerById={getFarmerById} />;
            default: return (
                <EmptyState icon={<CalendarIcon className="w-8 h-8 text-gray-400" />} title="No Data" message="Select a category to view details." />
            );
        }
    }

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={statType ? titleMap[statType] : 'Details'} wrapperClassName="z-[60]">
            <div className="max-h-[60vh] overflow-y-auto -mr-6 -ml-6 -mt-6 pr-4 pl-4 pt-2">
                {renderContent()}
            </div>
        </Modal>
    );
};
