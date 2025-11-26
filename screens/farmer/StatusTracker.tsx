import React from 'react';
import { BookingStatus } from '../../types';
import { CheckIcon } from '../../components/icons';
import { useLocalization } from '../../i18n/LanguageProvider';

const STEPS = [
  BookingStatus.Pending,
  BookingStatus.Accepted,
  BookingStatus.InProgress,
  BookingStatus.Completed,
];

// Map various detailed statuses to the main steps in our visual tracker
const getStepIndex = (status: BookingStatus): number => {
  switch (status) {
    case BookingStatus.Pending:
      return 0;
    case BookingStatus.Accepted:
    case BookingStatus.EnRoute:
      return 1;
    case BookingStatus.InProgress:
      return 2;
    case BookingStatus.Completed:
      return 3;
    case BookingStatus.Cancelled:
      return -1; // Special case for cancelled bookings
    default:
      return 0;
  }
};

export const StatusTracker: React.FC<{ status: BookingStatus }> = ({ status }) => {
    const { t } = useLocalization();
    const currentStepIndex = getStepIndex(status);
    const isFullyCompleted = status === BookingStatus.Completed;

    if (currentStepIndex === -1) { // Render a specific UI for cancelled bookings
        return (
            <div className="bg-red-50 p-3 text-center text-red-700 font-semibold text-sm border-t">
                {t('Cancelled')}
            </div>
        )
    }

    return (
        <div className="bg-slate-50 border-t p-4">
            <div className="flex items-start">
                {STEPS.map((step, index) => {
                    const isCompleted = isFullyCompleted || index < currentStepIndex;
                    const isActive = !isFullyCompleted && index === currentStepIndex;

                    return (
                        <React.Fragment key={step}>
                            <div className="flex flex-col items-center w-1/4">
                                <div className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300
                                    ${isCompleted ? 'bg-primary text-white' : ''}
                                    ${isActive ? 'bg-primary/20 text-primary ring-4 ring-primary/10' : ''}
                                    ${!isCompleted && !isActive ? 'bg-gray-200 text-gray-500' : ''}
                                `}>
                                    {isCompleted ? <CheckIcon className="w-4 h-4"/> : <span className="text-xs font-bold">{index + 1}</span>}
                                </div>
                                <p className={`mt-2 text-xs text-center px-1
                                    ${isActive ? 'font-bold text-primary' : 'text-textSecondary'}
                                `}>
                                    {t(step)}
                                </p>
                            </div>
                            {index < STEPS.length - 1 && (
                                <div className="flex-1 h-1 mt-3 rounded-full transition-colors duration-300
                                    ${isCompleted ? 'bg-primary' : 'bg-gray-200'}"
                                />
                            )}
                        </React.Fragment>
                    )
                })}
            </div>
        </div>
    );
};