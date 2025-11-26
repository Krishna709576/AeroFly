
import React, { useState, useEffect } from 'react';
import type { Booking, Role } from '../../types';
import { BookingStatus } from '../../types';
import { Modal } from '../../components/Modal';
import { Card, CardContent } from '../../components/Card';
import { STATUS_COLORS } from '../../constants';
import { CalendarIcon, LeafIcon, RupeeIcon, UsersIcon, CheckIcon, StarIcon, XIcon, MapPinIcon, TractorIcon } from '../../components/icons';
import { useLocalization } from '../../i18n/LanguageProvider';
import { useAppData } from '../../hooks/useAppData';
import { RatingForm } from './RatingForm';
import { Button } from '../../components/Button';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { MediaViewer } from './MediaViewer';
import { BookingMapDisplay } from './BookingMapDisplay';
import { LiveTrackingMap } from './LiveTrackingMap';

interface BookingDetailsModalProps {
    booking: Booking | null;
    isOpen: boolean;
    onClose: () => void;
    role: Role;
    children?: React.ReactNode;
    onUpload?: () => void;
}

const DetailItem: React.FC<{icon: React.ReactNode, label: string, value: string | React.ReactNode}> = ({ icon, label, value }) => (
    <div className="flex items-start space-x-3">
        <div className="text-primary mt-1">{icon}</div>
        <div>
            <p className="text-sm text-textSecondary">{label}</p>
            <p className="font-semibold text-textPrimary">{value}</p>
        </div>
    </div>
);


export const BookingDetailsModal: React.FC<BookingDetailsModalProps> = ({ booking, isOpen, onClose, role, children, onUpload }) => {
    const { t, language } = useLocalization();
    const { getFarmerById, cancelBooking } = useAppData();
    const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);
    
    if (!booking) return null;
    
    const farmer = getFarmerById(booking.farmerId);
    const locale = language === 'te' ? 'te-IN' : 'en-IN';
    const isTrackingActive = [BookingStatus.EnRoute, BookingStatus.InProgress].includes(booking.status);

    const handleCancelBooking = () => {
        setIsCancelConfirmOpen(true);
    };

    const handleConfirmCancel = () => {
        if (!booking) return;
        cancelBooking(booking.id);
        setIsCancelConfirmOpen(false);
        onClose();
    };

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title={t('bookingDetailsTitle', {id: booking.id.slice(-6)})}>
                <div className="space-y-4">
                    
                    {isTrackingActive ? (
                        <LiveTrackingMap booking={booking} />
                    ) : booking.mapArea ? (
                        <BookingMapDisplay mapArea={booking.mapArea} status={booking.status} />
                    ) : null}

                    <Card className="shadow-none border">
                        <CardContent>
                            <div className="grid grid-cols-2 gap-4">
                            <DetailItem icon={<LeafIcon className="w-5 h-5"/>} label={t('acres')} value={`${booking.acres} ${t('acres')}`} />
                            <DetailItem icon={<TractorIcon className="w-5 h-5"/>} label={t('crop')} value={booking.crop || 'Rice'} />
                            <DetailItem icon={<RupeeIcon className="w-5 h-5"/>} label={t('totalCost')} value={`₹${booking.cost.toLocaleString('en-IN')}`} />
                            <DetailItem icon={<CalendarIcon className="w-5 h-5"/>} label={t('bookedOnLabel')} value={new Date(booking.bookingDate).toLocaleDateString(locale)} />
                            <DetailItem icon={<CalendarIcon className="w-5 h-5"/>} label={t('preferredSprayDate')} value={new Date(booking.preferredSprayDate).toLocaleDateString(locale)} />
                            {booking.sprayDate && <DetailItem icon={<CheckIcon className="w-5 h-5"/>} label={t('sprayDate')} value={new Date(booking.sprayDate).toLocaleDateString(locale)} />}
                            {booking.mapArea ? (
                                <DetailItem icon={<MapPinIcon className="w-5 h-5"/>} label={t('farmArea')} value={<span className="text-green-600 font-semibold">{t('areaSelected')}</span>} />
                            ) : (
                                <DetailItem icon={<MapPinIcon className="w-5 h-5"/>} label={t('farmArea')} value={<span className="text-gray-500">{t('mapSkipped')}</span>} />
                            )}
                            <div className="col-span-2">
                                    <p className="text-sm text-textSecondary mb-1">{t('status')}</p>
                                    <span className={`px-3 py-1 text-sm font-medium rounded-full ${STATUS_COLORS[booking.status]}`}>{t(booking.status)}</span>
                            </div>
                            {role === 'provider' && farmer && (
                                <div className="col-span-2">
                                        <div className="flex items-center space-x-3">
                                            {farmer.profilePicture ? (
                                                <img src={farmer.profilePicture} alt={farmer.name} className="w-10 h-10 rounded-full object-cover" />
                                            ) : (
                                                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                                                    <UsersIcon className="w-6 h-6 text-gray-400" />
                                                </div>
                                            )}
                                            <div>
                                                <p className="text-sm text-textSecondary">Farmer Contact</p>
                                                <p className="font-semibold text-textPrimary">
                                                    <a href={`tel:${farmer.phone}`} className="text-secondary hover:underline">
                                                        {farmer.name} - {farmer.phone}
                                                    </a>
                                                </p>
                                            </div>
                                        </div>
                                </div>
                            )}
                            </div>
                        </CardContent>
                    </Card>

                    {booking.status === BookingStatus.Completed && (
                    <>
                        <MediaViewer media={booking.media} role={role} onUpload={onUpload} bookingId={booking.id} />
                        <div>
                            <h4 className="text-md font-semibold text-textPrimary mb-2">Feedback</h4>
                            {booking.rating ? (
                                <Card className="shadow-none border">
                                    <CardContent>
                                        <div className="flex items-center space-x-1">
                                            {[...Array(booking.rating)].map((_, i) => <StarIcon key={`filled-${i}`} className="w-5 h-5 text-yellow-400" fill="currentColor" />)}
                                            {[...Array(5 - (booking.rating || 0))].map((_, i) => <StarIcon key={`empty-${i}`} className="w-5 h-5 text-gray-300" />)}
                                            <span className="font-bold ml-2 text-sm text-textSecondary">{booking.rating}/5</span>
                                        </div>
                                        {booking.review && <p className="text-sm text-textSecondary mt-2 italic">"{booking.review}"</p>}
                                    </CardContent>
                                </Card>
                            ) : role === 'farmer' ? (
                                <RatingForm booking={booking} onSubmit={onClose} />
                            ) : (
                                <Card className="shadow-none border">
                                    <CardContent>
                                        <p className="text-sm text-textSecondary text-center">The farmer has not submitted a review yet.</p>
                                    </CardContent>
                                </Card>
                            )}
                        </div>
                    </>
                    )}

                    {role === 'farmer' && booking.status === BookingStatus.Pending && (
                        <div className="mt-4 border-t pt-4">
                            <Button variant="danger" onClick={handleCancelBooking} className="w-full" leftIcon={<XIcon className="w-5 h-5"/>}>
                                Cancel Booking
                            </Button>
                        </div>
                    )}
                    {children}
                </div>
            </Modal>
            <ConfirmationModal
                isOpen={isCancelConfirmOpen}
                onClose={() => setIsCancelConfirmOpen(false)}
                onConfirm={handleConfirmCancel}
                title="Cancel Booking?"
                message="Are you sure you want to cancel this booking? This action cannot be undone."
                confirmText="Yes, Cancel"
                confirmVariant="danger"
            />
        </>
    );
};
