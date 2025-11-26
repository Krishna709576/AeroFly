
import React, { useState } from 'react';
import type { Booking } from '../../types';
import { ChevronLeftIcon, ChevronRightIcon } from '../../components/icons';
import { STATUS_COLORS } from '../../constants';

interface JobCalendarProps {
    bookings: Booking[];
    onJobSelect: (booking: Booking) => void;
}

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const JobCalendar: React.FC<JobCalendarProps> = ({ bookings, onJobSelect }) => {
    const [currentDate, setCurrentDate] = useState(new Date());

    const goToNextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    };

    const goToPrevMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    };

    const renderHeader = () => (
        <div className="flex items-center justify-between p-4">
            <h2 className="text-lg font-semibold text-textPrimary">
                {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
            </h2>
            <div className="flex space-x-2">
                <button onClick={goToPrevMonth} className="p-2 rounded-full hover:bg-slate-700">
                    <ChevronLeftIcon className="w-5 h-5" />
                </button>
                <button onClick={goToNextMonth} className="p-2 rounded-full hover:bg-slate-700">
                    <ChevronRightIcon className="w-5 h-5" />
                </button>
            </div>
        </div>
    );

    const renderDays = () => (
        <div className="grid grid-cols-7 text-center text-xs font-semibold text-textSecondary p-2">
            {WEEK_DAYS.map(day => <div key={day}>{day}</div>)}
        </div>
    );
    
    const renderCells = () => {
        const month = currentDate.getMonth();
        const year = currentDate.getFullYear();
        const firstDayOfMonth = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
    
        const cells: React.ReactNode[] = [];
    
        // Add empty cells for the days before the first day of the month
        for (let i = 0; i < firstDayOfMonth; i++) {
            cells.push(<div key={`empty-${i}`} className="border-r border-b border-slate-700" />);
        }
    
        // Add cells for each day of the month
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month, day);
            const isToday = date.toDateString() === new Date().toDateString();
            
            const bookingsForDay = bookings.filter(b => {
                const dateString = b.sprayDate || b.preferredSprayDate;
                if (!dateString) return false;
                // dateString is YYYY-MM-DD. Need to convert to a local timezone date object for comparison.
                const [y, m, d] = dateString.split('-').map(Number);
                const bookingDate = new Date(y, m - 1, d);
                return bookingDate.toDateString() === date.toDateString();
            });
    
            cells.push(
                <div key={day} className="relative h-24 sm:h-28 border-r border-b border-slate-700 p-1.5 overflow-auto">
                    <span className={`flex items-center justify-center text-sm w-7 h-7 rounded-full ${isToday ? 'bg-primary text-white' : ''}`}>
                        {day}
                    </span>
                    <div className="mt-1 space-y-1">
                        {bookingsForDay.map(booking => (
                            <button
                                key={booking.id}
                                onClick={() => onJobSelect(booking)}
                                className={`w-full text-left text-xs p-1 rounded-md truncate transition-colors ${STATUS_COLORS[booking.status]} hover:opacity-80`}
                            >
                                #{booking.id.slice(-4)} - {booking.acres} ac
                            </button>
                        ))}
                    </div>
                </div>
            );
        }
        
        // Add empty cells to fill the grid
        const totalCells = cells.length;
        const remainingCells = (7 - (totalCells % 7)) % 7;
        for (let i = 0; i < remainingCells; i++) {
             cells.push(<div key={`empty-fill-${i}`} className="border-r border-b border-slate-700" />);
        }
    
        return <div className="grid grid-cols-7 border-l border-t border-slate-700">{cells}</div>;
    };

    return (
        <div>
            {renderHeader()}
            {renderDays()}
            {renderCells()}
        </div>
    );
};
