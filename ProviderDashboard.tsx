
import React, { useState, useMemo } from 'react';
import { useAppData } from './hooks/useAppData';
import type { Booking } from './types';
import { BookingStatus } from './types';
import { Card, CardContent, CardHeader } from './components/Card';
import { Button } from './components/Button';
import { JobDetailsModal } from './screens/provider/JobDetailsModal';
import { ProviderSettingsModal } from './screens/provider/ProviderSettingsModal';
import { SettingsIcon, UsersIcon, LeafIcon, TrendingUpIcon, StarIcon, CheckIcon, CalendarIcon, ListIcon, CheckBadgeIcon, TrendingDownIcon } from './components/icons';
import { EmptyState } from './components/EmptyState';
import { ProviderJobListItem } from './screens/provider/ProviderJobListItem';
import { JobCalendar } from './screens/provider/JobCalendar';
import { StatsDetailModal } from './screens/provider/StatsDetailModal';


interface StatCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  iconBgColor: string;
  change?: number;
  changePeriod?: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, iconBgColor, change, changePeriod = "vs last month", ...props }) => {
    const hasChange = typeof change === 'number';
    const isIncrease = hasChange && change >= 0;
    const isDecrease = hasChange && change < 0;
    const changeColor = isIncrease ? 'text-green-500' : 'text-red-500';

    return (
        <Card {...props} className="transition-all duration-200 hover:shadow-glow hover:-translate-y-1 flex flex-col">
            <CardContent className="flex-grow flex flex-col justify-between">
                <div className="flex justify-between items-start">
                    <div className={`p-3 rounded-lg text-white ${iconBgColor}`}>
                        {icon}
                    </div>
                    {hasChange && (
                        <div className={`flex items-center text-sm font-semibold ${changeColor}`}>
                            {isIncrease ? <TrendingUpIcon className="w-4 h-4 mr-1"/> : <TrendingDownIcon className="w-4 h-4 mr-1"/>}
                            <span>{Math.abs(change).toFixed(1)}%</span>
                        </div>
                    )}
                </div>
                <div className="mt-4">
                    <p className="text-3xl font-bold text-textPrimary">{value}</p>
                    <p className="text-sm text-textSecondary">{title}</p>
                </div>
                <div className="mt-4 text-xs text-textSecondary flex justify-between items-center">
                    <span>{hasChange ? changePeriod : "Overall"}</span>
                    <span className="font-semibold text-primary-light hover:underline cursor-pointer">
                        View History →
                    </span>
                </div>
            </CardContent>
        </Card>
    );
};


const filterBookingsByTime = (bookings: Booking[], filter: string): Booking[] => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const getStartDate = (f: string) => {
        const date = new Date(today);
        switch (f) {
            case 'today': return date;
            case '7days': date.setDate(date.getDate() - 6); return date;
            case '30days': date.setDate(date.getDate() - 29); return date;
            case '3months': date.setMonth(date.getMonth() - 3); return date;
            case '1year': date.setFullYear(date.getFullYear() - 1); return date;
            default: return null; // 'overall'
        }
    };

    const startDate = getStartDate(filter);
    if (!startDate) return bookings;

    return bookings.filter(booking => {
        const dateString = ([BookingStatus.Completed, BookingStatus.Cancelled].includes(booking.status))
            ? (booking.sprayDate || booking.bookingDate)
            : booking.bookingDate;
            
        const bookingDate = new Date(dateString);
        return bookingDate >= startDate && bookingDate <= now;
    });
};

export const ProviderDashboard: React.FC = () => {
    const { bookings, provider, providerAvailability, activeDetailBooking, setActiveDetailBooking, providerDashboardView, setProviderDashboardView } = useAppData();
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    
    const [statsModal, setStatsModal] = useState<{ isOpen: boolean; type: 'earnings' | 'rating' | 'acres' | 'farmers' | null }>({
        isOpen: false,
        type: null,
    });


    const [pendingFilter, setPendingFilter] = useState('today');
    const [activeFilter, setActiveFilter] = useState('today');
    const [completedFilter, setCompletedFilter] = useState('today');
    
    const openStatsModal = (type: 'earnings' | 'rating' | 'acres' | 'farmers') => {
        setStatsModal({ isOpen: true, type });
    };

    const closeStatsModal = () => {
        setStatsModal({ isOpen: false, type: null });
    };

    const { pending, active, completed, stats, upcomingJobs } = useMemo(() => {
        const allPending = bookings.filter(b => b.status === BookingStatus.Pending).sort((a, b) => new Date(b.bookingDate).getTime() - new Date(a.bookingDate).getTime());
        const allActive = bookings.filter(b => [BookingStatus.Accepted, BookingStatus.EnRoute, BookingStatus.InProgress].includes(b.status));
        const allCompleted = bookings.filter(b => [BookingStatus.Completed, BookingStatus.Cancelled].includes(b.status)).sort((a, b) => new Date(b.sprayDate || b.bookingDate).getTime() - new Date(a.sprayDate || a.bookingDate).getTime());

        const pending = filterBookingsByTime(allPending, pendingFilter);
        const active = filterBookingsByTime(allActive, activeFilter);
        const completed = filterBookingsByTime(allCompleted, completedFilter);

        const completedJobs = bookings.filter(b => b.status === BookingStatus.Completed);

        // Overall Stats
        const completedAndRatedJobs = completedJobs.filter(b => b.rating);
        const totalRating = completedAndRatedJobs.reduce((sum, j) => sum + j.rating!, 0);
        const averageRating = completedAndRatedJobs.length > 0 ? (totalRating / completedAndRatedJobs.length).toFixed(1) : 'N/A';

        // Trend Stats (vs last 30 days)
        const now = new Date();
        const thirtyDaysAgo = new Date(new Date().setDate(now.getDate() - 30));
        const sixtyDaysAgo = new Date(new Date().setDate(now.getDate() - 60));

        const jobsLast30Days = completedJobs.filter(b => new Date(b.sprayDate || b.bookingDate) >= thirtyDaysAgo);
        const jobs30to60DaysAgo = completedJobs.filter(b => {
            const d = new Date(b.sprayDate || b.bookingDate);
            return d >= sixtyDaysAgo && d < thirtyDaysAgo;
        });

        const earningsLast30 = jobsLast30Days.reduce((sum, j) => sum + j.cost, 0);
        const acresLast30 = jobsLast30Days.reduce((sum, j) => sum + j.acres, 0);
        const earningsPrev30 = jobs30to60DaysAgo.reduce((sum, j) => sum + j.cost, 0);
        const acresPrev30 = jobs30to60DaysAgo.reduce((sum, j) => sum + j.acres, 0);
        
        const calculateChange = (current: number, previous: number) => {
            if (previous === 0) return current > 0 ? 100 : 0;
            return ((current - previous) / previous) * 100;
        };

        const stats = {
            farmersServed: new Set(completedJobs.map(j => j.farmerId)).size,
            acresSprayed: completedJobs.reduce((sum, j) => sum + j.acres, 0),
            earnings: `₹${completedJobs.reduce((sum, j) => sum + j.cost, 0).toLocaleString('en-IN')}`,
            avgRating: averageRating,
            earningsChange: calculateChange(earningsLast30, earningsPrev30),
            acresChange: calculateChange(acresLast30, acresPrev30),
        };
        
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowString = tomorrow.toISOString().split('T')[0];
        const upcomingJobs = bookings.filter(b => b.preferredSprayDate === tomorrowString && b.status === BookingStatus.Accepted);

        return { pending, active, completed, stats, upcomingJobs };
    }, [bookings, pendingFilter, activeFilter, completedFilter]);

    const renderJobList = (title: string, jobs: Booking[], emptyMessage: string, filter: string, setFilter: (f: string) => void, isHighlighted = false) => (
        <Card className={isHighlighted ? 'border-2 border-amber-400' : ''}>
            <CardHeader className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-textPrimary">{title} ({jobs.length})</h3>
                <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="bg-surface border border-slate-600 text-textPrimary text-sm rounded-lg focus:ring-primary focus:border-primary block p-2"
                    aria-label={`Filter ${title} by time period`}
                >
                    <option value="today">Today</option>
                    <option value="7days">Last 7 days</option>
                    <option value="30days">Last 30 days</option>
                    <option value="3months">Last 3 months</option>
                    <option value="1year">Last 1 year</option>
                    <option value="overall">Overall</option>
                </select>
            </CardHeader>
             <div className="divide-y divide-slate-600">
                {jobs.length === 0 ? (
                    <EmptyState 
                        icon={<CheckIcon className="w-8 h-8 text-green-500" />}
                        title="All Caught Up!"
                        message={emptyMessage}
                    />
                ) : (
                    <div>
                        {jobs.map(job => (
                            <ProviderJobListItem key={job.id} booking={job} onClick={() => setActiveDetailBooking(job)} />
                        ))}
                    </div>
                )}
            </div>
        </Card>
    );

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <aside className="lg:col-span-1 space-y-6">
                 <Card>
                    <CardContent>
                        <div className="flex justify-between items-start">
                             <div>
                                <div className="flex items-center space-x-2">
                                    <h2 className="text-2xl font-bold text-textPrimary">{provider.name}</h2>
                                    {provider.isVerified && <CheckBadgeIcon className="w-6 h-6 text-blue-500" />}
                                </div>
                                 <p className="font-semibold text-textSecondary mt-1">{provider.droneModel}</p>
                                <p className={`text-sm font-medium mt-1 ${providerAvailability.available ? 'text-green-500' : 'text-red-500'}`}>
                                    {providerAvailability.available ? 'Accepting new bookings' : 'Bookings disabled'}
                                </p>
                            </div>
                            <Button variant="neutral" size="sm" onClick={() => setIsSettingsOpen(true)} className="!p-2">
                                <SettingsIcon className="w-5 h-5"/>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
                <div className="grid grid-cols-2 gap-4">
                    <StatCard 
                        title="Total Earnings" 
                        value={stats.earnings} 
                        icon={<TrendingUpIcon className="w-6 h-6"/>} 
                        iconBgColor="bg-secondary" 
                        onClick={() => openStatsModal('earnings')} 
                        className="cursor-pointer"
                        change={stats.earningsChange}
                        changePeriod="vs last 30 days"
                    />
                    <StatCard 
                        title="Avg. Rating" 
                        value={stats.avgRating} 
                        icon={<StarIcon className="w-6 h-6"/>} 
                        iconBgColor="bg-amber-500" 
                        onClick={() => openStatsModal('rating')} 
                        className="cursor-pointer" 
                    />
                    <StatCard 
                        title="Acres Sprayed" 
                        value={stats.acresSprayed} 
                        icon={<LeafIcon className="w-6 h-6"/>} 
                        iconBgColor="bg-green-600" 
                        onClick={() => openStatsModal('acres')} 
                        className="cursor-pointer"
                        change={stats.acresChange}
                        changePeriod="vs last 30 days"
                    />
                    <StatCard 
                        title="Farmers Served" 
                        value={stats.farmersServed} 
                        icon={<UsersIcon className="w-6 h-6"/>} 
                        iconBgColor="bg-primary" 
                        onClick={() => openStatsModal('farmers')} 
                        className="cursor-pointer" 
                    />
                </div>
            </aside>

            <main className="lg:col-span-2 space-y-6">
                {upcomingJobs.length > 0 && (
                    <Card className="border-2 border-blue-400">
                         <CardHeader>
                            <h3 className="text-xl font-bold text-textPrimary">Upcoming Jobs (Tomorrow)</h3>
                        </CardHeader>
                        <div className="divide-y divide-slate-600">
                             {upcomingJobs.map(job => (
                                <ProviderJobListItem key={job.id} booking={job} onClick={() => setActiveDetailBooking(job)} />
                            ))}
                        </div>
                    </Card>
                )}
                <div className="bg-slate-800 p-1 rounded-full flex items-center space-x-1 max-w-xs">
                    <button
                        onClick={() => setProviderDashboardView('list')}
                        className={`w-1/2 flex items-center justify-center space-x-2 px-4 py-2 text-sm font-semibold rounded-full transition-colors ${
                            providerDashboardView === 'list' ? 'bg-slate-600 text-textPrimary shadow-soft' : 'text-textSecondary hover:bg-slate-700'
                        }`}
                    >
                        <ListIcon className="w-5 h-5" />
                        <span>Job Lists</span>
                    </button>
                    <button
                        onClick={() => setProviderDashboardView('calendar')}
                        className={`w-1/2 flex items-center justify-center space-x-2 px-4 py-2 text-sm font-semibold rounded-full transition-colors ${
                            providerDashboardView === 'calendar' ? 'bg-slate-600 text-textPrimary shadow-soft' : 'text-textSecondary hover:bg-slate-700'
                        }`}
                    >
                        <CalendarIcon className="w-5 h-5" />
                        <span>Calendar</span>
                    </button>
                </div>
                {providerDashboardView === 'list' ? (
                    <div className="space-y-8">
                        {renderJobList('Pending Requests', pending, 'There are no pending requests for this period.', pendingFilter, setPendingFilter, true)}
                        {renderJobList('Active Jobs', active, 'You have no active jobs for this period.', activeFilter, setActiveFilter)}
                        {renderJobList('Job History', completed, 'You have no completed jobs for this period.', completedFilter, setCompletedFilter)}
                    </div>
                ) : (
                    <Card>
                        <JobCalendar bookings={bookings} onJobSelect={setActiveDetailBooking} />
                    </Card>
                )}
            </main>
            
            <JobDetailsModal
                job={activeDetailBooking}
                isOpen={!!activeDetailBooking}
                onClose={() => setActiveDetailBooking(null)}
            />
            <ProviderSettingsModal
                isOpen={isSettingsOpen}
                onClose={() => setIsSettingsOpen(false)}
            />
            <StatsDetailModal
                isOpen={statsModal.isOpen}
                onClose={closeStatsModal}
                statType={statsModal.type}
                bookings={bookings}
            />
        </div>
    );
};
