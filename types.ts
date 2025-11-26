

// FIX: Add import for ReactNode to resolve 'Cannot find namespace React' error.
import type { ReactNode } from 'react';

export type Role = 'farmer' | 'provider' | null;

export enum PaymentMode {
  Cash = 'Cash',
  UPI = 'UPI',
}

export enum BookingStatus {
  Pending = 'Pending',
  Accepted = 'Accepted',
  EnRoute = 'En-route',
  InProgress = 'In Progress',
  Completed = 'Completed',
  Cancelled = 'Cancelled',
}

export interface User {
  id: string; // Corresponds to Firebase UID
  name: string;
  phone: string;
  email: string;
  profilePicture?: string | null;
  role: 'farmer';
}

export interface Provider {
  id:string; // Corresponds to Firebase UID
  name: string;
  phone: string;
  email: string;
  role: 'provider';
  isVerified: boolean;
  droneModel: string;
  droneSpecs: Record<string, string>;
  upiName: string;
  upiId: string;
  qrCodeImage?: string | null;
  // For custom TOTP implementation
  totpSecret?: string;
  totpEnrolled: boolean;
}

export interface Booking {
  id: string;
  farmerId: string;
  providerId: string;
  acres: number;
  crop: string; // Added crop type
  cost: number;
  paymentMode: PaymentMode;
  status: BookingStatus;
  bookingDate: string; // ISO string
  preferredSprayDate: string;
  sprayDate: string | null;
  media: { url: string; type: 'image' | 'video' | 'audio' }[];
  rating?: number;
  review?: string;
  mapArea?: { lat: number; lng: number }[] | null;
}

export interface Notification {
  id: string;
  farmerId: string;
  bookingId: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface AnimationState {
  progress: number;
  lastUpdated: number;
  status: BookingStatus;
}

export interface CommodityPrice {
  cropName: string;
  market: string; // Add market name for authenticity
  modalPrice: number; // Most frequent price
  minPrice: number;
  maxPrice: number;
  lastUpdated: string; // ISO string
}

export interface ConversationTurn {
    id: number;
    sender: 'user' | 'ai';
    content: ReactNode;
    actions?: { label: string; intent: string; payload?: any }[];
}