
import React, { useState } from 'react';
import type { Booking, BookingStatus } from '../../types';
import { BookingStatus as BookingStatusEnum } from '../../types';
import { BookingDetailsModal as FarmerBookingDetailsModal } from '../farmer/BookingDetailsModal';
import { useAppData } from '../../hooks/useAppData';
import { Button } from '../../components/Button';
import { PROVIDER_ACTIONABLE_STATUSES } from '../../constants';
import { CameraIcon, CheckIcon, XIcon } from '../../components/icons';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { UploadMediaModal } from './CompleteJobModal';

interface JobDetailsModalProps {
    job: Booking | null;
    isOpen: boolean;
    onClose: () => void;
}

const statusTransitions: Record<BookingStatus, BookingStatus | null> = {
    [BookingStatusEnum.Accepted]: BookingStatusEnum.EnRoute,
    [BookingStatusEnum.EnRoute]: BookingStatusEnum.InProgress,
    [BookingStatusEnum.InProgress]: BookingStatusEnum.Completed,
    [BookingStatusEnum.Pending]: null,
    [BookingStatusEnum.Completed]: null,
    [BookingStatusEnum.Cancelled]: null,
};

export const JobDetailsModal: React.FC<JobDetailsModalProps> = ({ job, isOpen, onClose }) => {
    const { updateBookingStatus, cancelBooking } = useAppData();
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [confirmState, setConfirmState] = useState<{
        isOpen: boolean;
        title: string;
        message: React.ReactNode;
        onConfirm: () => void;
        confirmVariant?: 'primary' | 'danger';
    }>({ isOpen: false, title: '', message: '', onConfirm: () => {} });

    if (!job) return null;

    const handleAccept = () => {
        setConfirmState({
            isOpen: true,
            title: 'Accept Booking?',
            message: `This will confirm the job and mark it as 'En-route'. The farmer will be notified that you are on your way.`,
            onConfirm: () => {
                updateBookingStatus(job.id, BookingStatusEnum.EnRoute);
                setConfirmState({ ...confirmState, isOpen: false });
                onClose();
            },
            confirmVariant: 'primary'
        });
    };

    const handleCancel = () => {
        setConfirmState({
            isOpen: true,
            title: 'Cancel Booking?',
            message: 'This action cannot be undone. The farmer will be notified.',
            onConfirm: () => {
                cancelBooking(job.id);
                setConfirmState({ ...confirmState, isOpen: false });
                onClose();
            },
            confirmVariant: 'danger'
        });
    };
    
    const handleStatusUpdate = () => {
        const nextStatus = statusTransitions[job.status];
        if (!nextStatus) return;
        
        const isCompleting = nextStatus === BookingStatusEnum.Completed;
        const title = isCompleting ? 'Complete Job?' : `Update to "${nextStatus}"?`;
        const message = isCompleting 
            ? 'This will mark the job as complete and notify the farmer. You can upload footage afterwards.'
            : `This will change the job status to "${nextStatus}" and notify the farmer.`;

        setConfirmState({
            isOpen: true,
            title,
            message,
            onConfirm: () => {
                updateBookingStatus(job.id, nextStatus);
                setConfirmState({ ...confirmState, isOpen: false });
                onClose();
            },
            confirmVariant: 'primary'
        });
    }
    
    const renderActions = () => {
        if (job.status === BookingStatusEnum.Pending) {
            return (
                <div className="flex justify-end space-x-2 mt-4">
                    <Button variant="danger" onClick={handleCancel} leftIcon={<XIcon className="w-5 h-5"/>}>Cancel</Button>
                    <Button variant="primary" onClick={handleAccept} leftIcon={<CheckIcon className="w-5 h-5"/>}>Accept & Start</Button>
                </div>
            );
        }

        if (PROVIDER_ACTIONABLE_STATUSES.includes(job.status)) {
            const nextStatus = statusTransitions[job.status];
            const isCompleting = nextStatus === BookingStatusEnum.Completed;
             return (
                <div className="mt-4">
                    <Button onClick={handleStatusUpdate} className="w-full">
                        {isCompleting ? "Complete Job" : `Update to "${nextStatus}"`}
                    </Button>
                </div>
            );
        }

        if (job.status === BookingStatusEnum.Completed) {
            return (
                 <div className="mt-4">
                    <Button onClick={() => setIsUploadModalOpen(true)} variant="secondary" className="w-full" leftIcon={<CameraIcon className="w-5 h-5"/>}>
                        Upload Footage
                    </Button>
                </div>
            )
        }

        return null;
    };

    return (
        <>
            <FarmerBookingDetailsModal
                booking={job}
                isOpen={isOpen}
                onClose={onClose}
                role="provider"
                onUpload={() => setIsUploadModalOpen(true)}
            >
                {renderActions()}
            </FarmerBookingDetailsModal>
             <ConfirmationModal 
                isOpen={confirmState.isOpen}
                onClose={() => setConfirmState({ ...confirmState, isOpen: false })}
                onConfirm={confirmState.onConfirm}
                title={confirmState.title}
                message={confirmState.message}
                confirmVariant={confirmState.confirmVariant}
            />
            {job && (
                 <UploadMediaModal
                    isOpen={isUploadModalOpen}
                    onClose={() => setIsUploadModalOpen(false)}
                    booking={job}
                />
            )}
        </>
    );
};
