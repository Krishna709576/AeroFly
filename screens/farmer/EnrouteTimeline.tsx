
import React from 'react';
import { CheckIcon, ClockIcon, DroneIcon, TractorIcon } from '../../components/icons';

type EnroutePhase = 'preparing' | 'traveling' | 'arrived';

interface EnrouteTimelineProps {
    phase: EnroutePhase;
    eta: number;
}

const TimelineItem: React.FC<{
    icon: React.ReactNode;
    title: string;
    subtitle: string;
    isCompleted: boolean;
    isActive: boolean;
    isLast?: boolean;
}> = ({ icon, title, subtitle, isCompleted, isActive, isLast = false }) => {
    
    const getIconClasses = () => {
        if (isCompleted) return "bg-primary text-white";
        if (isActive) return "bg-secondary text-white ring-4 ring-secondary/20 animate-pulse";
        return "bg-gray-200 text-gray-500";
    };

    return (
        <div className="flex space-x-2 sm:space-x-3">
            <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors duration-300 ${getIconClasses()}`}>
                    {isCompleted ? <CheckIcon className="w-5 h-5"/> : icon}
                </div>
                {!isLast && (
                     <div className={`flex-1 w-0.5 mt-1 transition-colors duration-300 ${isCompleted ? 'bg-primary' : 'bg-gray-200'}`}></div>
                )}
            </div>
            <div className="pb-4 sm:pb-6">
                <p className={`font-bold transition-colors duration-300 ${isActive || isCompleted ? 'text-textPrimary' : 'text-textSecondary'}`}>
                    {title}
                </p>
                <p className={`text-sm transition-colors duration-300 ${isActive ? 'text-secondary' : 'text-textSecondary'}`}>
                    {subtitle}
                </p>
            </div>
        </div>
    );
};


export const EnrouteTimeline: React.FC<EnrouteTimelineProps> = ({ phase, eta }) => {
    const phaseIndex = { preparing: 0, traveling: 1, arrived: 2 }[phase];

    const timelineData = [
        {
            icon: <ClockIcon className="w-5 h-5" />,
            title: "Booking Accepted",
            getSubtitle: () => "The provider will prepare the drone for departure."
        },
        {
            icon: <DroneIcon className="w-5 h-5" />,
            title: "On the Way",
            getSubtitle: () => (phase === 'preparing' || phase === 'traveling') ? `Arriving in approx. ${eta} minutes` : "Drone is en-route."
        },
        {
            icon: <TractorIcon className="w-5 h-5" />,
            title: "Arriving at Farm",
            getSubtitle: () => phase === 'arrived' ? "The drone has arrived." : "The drone is nearing your location."
        }
    ];

    return (
        <div>
            {timelineData.map((item, index) => (
                <TimelineItem 
                    key={item.title}
                    icon={item.icon}
                    title={item.title}
                    subtitle={item.getSubtitle()}
                    isCompleted={index < phaseIndex}
                    isActive={index === phaseIndex}
                    isLast={index === timelineData.length - 1}
                />
            ))}
        </div>
    );
};
