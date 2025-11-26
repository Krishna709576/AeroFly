
import React, { useState, useMemo } from 'react';
import { useAppData } from '../../hooks/useAppData';
import { useLocalization } from '../../i18n/LanguageProvider';
import { Card, CardContent } from '../../components/Card';
import { Button } from '../../components/Button';
import { 
    TractorIcon, 
    LeafIcon, 
    RupeeIcon, 
    CalendarIcon, 
    MapPinIcon, 
    DroneIcon,
    PlusIcon
} from '../../components/icons';
import { BookingListItem } from './BookingListItem';
import { CommodityPrices } from './CommodityPrices';
import { BookingModal } from '../provider/BookingModal';
import { BookingDetailsModal } from './BookingDetailsModal';
import { ProfilePictureModal } from './ProfilePictureModal';
import { BookingStatus } from '../../types';

export const FarmerDashboard: React.FC = () => {
    const { t } = useLocalization();
    const { 
        farmer, bookings, openBookingModal, closeBookingModal, isBookingModalOpen,
        activeDetailBooking, setActiveDetailBooking, updateFarmerProfilePicture
    } = useAppData();
    
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

    // Derived State
    const activeBooking = bookings.find(b => 
        b.farmerId === farmer?.id && 
        [BookingStatus.Accepted, BookingStatus.EnRoute, BookingStatus.InProgress].includes(b.status)
    );
    
    const recentBookings = bookings
        .filter(b => b.farmerId === farmer?.id)
        .sort((a, b) => new Date(b.bookingDate).getTime() - new Date(a.bookingDate).getTime())
        .slice(0, 5);

    const totalSpent = bookings
        .filter(b => b.farmerId === farmer?.id && b.status === BookingStatus.Completed)
        .reduce((sum, b) => sum + b.cost, 0);

    const totalAcres = bookings
        .filter(b => b.farmerId === farmer?.id && b.status === BookingStatus.Completed)
        .reduce((sum, b) => sum + b.acres, 0);

    return (
        <div className="space-y-6 max-w-7xl mx-auto pb-12">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center space-x-4">
                    <button 
                        onClick={() => setIsProfileModalOpen(true)}
                        className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-primary hover:border-accent transition-colors focus:outline-none"
                    >
                        {farmer?.profilePicture ? (
                            <img src={farmer.profilePicture} alt="Profile" className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full bg-slate-700 flex items-center justify-center">
                                <TractorIcon className="w-8 h-8 text-slate-400" />
                            </div>
                        )}
                        <div className="absolute inset-0 bg-black/20 hover:bg-black/0 transition-colors" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-textPrimary">
                            {t('welcome', { name: farmer?.name || 'Farmer' })}
                        </h1>
                        <p className="text-textSecondary">{t('welcomeSubtitle')}</p>
                    </div>
                </div>
                <Button 
                    onClick={() => openBookingModal()} 
                    size="lg" 
                    className="shadow-glow"
                    leftIcon={<PlusIcon className="w-5 h-5" />}
                >
                    {t('bookNewSpray')}
                </Button>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="bg-gradient-to-br from-blue-900/50 to-slate-800 border-l-4 border-blue-500">
                    <CardContent className="p-4">
                        <div className="text-blue-400 mb-1"><CalendarIcon className="w-6 h-6"/></div>
                        <div className="text-2xl font-bold text-textPrimary">{bookings.filter(b => b.farmerId === farmer?.id && b.status === BookingStatus.Pending).length}</div>
                        <div className="text-xs text-textSecondary uppercase font-semibold">Pending Requests</div>
                    </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-green-900/50 to-slate-800 border-l-4 border-green-500">
                    <CardContent className="p-4">
                        <div className="text-green-400 mb-1"><LeafIcon className="w-6 h-6"/></div>
                        <div className="text-2xl font-bold text-textPrimary">{totalAcres}</div>
                        <div className="text-xs text-textSecondary uppercase font-semibold">Total Acres Sprayed</div>
                    </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-purple-900/50 to-slate-800 border-l-4 border-purple-500">
                    <CardContent className="p-4">
                        <div className="text-purple-400 mb-1"><RupeeIcon className="w-6 h-6"/></div>
                        <div className="text-2xl font-bold text-textPrimary">₹{totalSpent.toLocaleString('en-IN')}</div>
                        <div className="text-xs text-textSecondary uppercase font-semibold">Total Spent</div>
                    </CardContent>
                </Card>
                 <Card className="bg-gradient-to-br from-orange-900/50 to-slate-800 border-l-4 border-orange-500 cursor-pointer hover:bg-slate-700/50 transition-colors" onClick={() => openBookingModal()}>
                    <CardContent className="p-4 flex flex-col items-center justify-center text-center h-full">
                        <DroneIcon className="w-8 h-8 text-orange-400 mb-2"/>
                        <div className="font-bold text-textPrimary">Book Service</div>
                        <div className="text-xs text-textSecondary">Schedule Now</div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Content Column */}
                <div className="lg:col-span-2 space-y-6">
                    
                    {/* Active Booking Hero Card */}
                    {activeBooking && (
                        <div className="animate-fade-in">
                            <h2 className="text-xl font-bold text-textPrimary mb-3 flex items-center">
                                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse mr-2"></span>
                                Active Job
                            </h2>
                            <div className="border-2 border-primary/50 rounded-xl overflow-hidden shadow-glow">
                                <BookingListItem booking={activeBooking} onClick={() => setActiveDetailBooking(activeBooking)} />
                            </div>
                        </div>
                    )}

                    {/* Recent Bookings List */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <h2 className="text-xl font-bold text-textPrimary">{t('myBookings')}</h2>
                        </div>
                        <div className="space-y-3">
                            {recentBookings.length > 0 ? (
                                recentBookings.map(booking => (
                                    <BookingListItem 
                                        key={booking.id} 
                                        booking={booking} 
                                        onClick={() => setActiveDetailBooking(booking)} 
                                    />
                                ))
                            ) : (
                                <div className="text-center py-10 bg-surface rounded-xl border border-dashed border-slate-600">
                                    <TractorIcon className="w-12 h-12 text-slate-600 mx-auto mb-3"/>
                                    <p className="text-textSecondary">No booking history found.</p>
                                    <Button variant="neutral" className="mt-4" onClick={() => openBookingModal()}>Make your first booking</Button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Sidebar Column */}
                <div className="space-y-6">
                    <CommodityPrices />
                    
                    {/* Provider Info Card (Mock) */}
                    <Card>
                        <CardContent>
                            <h3 className="font-bold text-textPrimary mb-2">Service Partner</h3>
                            <div className="flex items-center space-x-3 mb-4">
                                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                                    <DroneIcon className="w-6 h-6 text-primary"/>
                                </div>
                                <div>
                                    <div className="font-semibold text-textPrimary">AeroSpray Dynamics</div>
                                    <div className="text-xs text-textSecondary">Verified Provider</div>
                                </div>
                            </div>
                            <div className="text-sm text-textSecondary space-y-1">
                                <div className="flex justify-between">
                                    <span>Base Location:</span>
                                    <span className="text-textPrimary">Tanuku, AP</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Drone:</span>
                                    <span className="text-textPrimary">AG-250 (25L)</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Modals */}
            <BookingModal isOpen={isBookingModalOpen} onClose={closeBookingModal} />
            <BookingDetailsModal
                booking={activeDetailBooking}
                isOpen={!!activeDetailBooking}
                onClose={() => setActiveDetailBooking(null)}
                role="farmer"
            />
            <ProfilePictureModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} />
        </div>
    );
};
