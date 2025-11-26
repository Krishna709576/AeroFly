
import { BookingStatus } from './types';

export const PRICE_PER_ACRE = 500;

export const STATUS_COLORS: Record<BookingStatus, string> = {
  'Pending': 'bg-yellow-100 text-yellow-800',
  'Accepted': 'bg-blue-100 text-blue-800',
  'En-route': 'bg-indigo-100 text-indigo-800',
  'In Progress': 'bg-cyan-100 text-cyan-800',
  'Completed': 'bg-green-100 text-green-800',
  'Cancelled': 'bg-red-100 text-red-800',
};

// Fix: 'import type' prevents using BookingStatus enum as a value. Changed to a standard import.
export const PROVIDER_ACTIONABLE_STATUSES: BookingStatus[] = [
  BookingStatus.Accepted,
  BookingStatus.EnRoute,
  BookingStatus.InProgress,
];