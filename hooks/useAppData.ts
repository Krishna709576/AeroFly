
import React, { createContext, useContext, useState, ReactNode, useMemo, useCallback, useEffect } from 'react';
import type { Booking, User, Provider, BookingStatus, PaymentMode, Notification, Role, AnimationState, ConversationTurn } from '../types';
import { BookingStatus as BookingStatusEnum, PaymentMode as PaymentModeEnum } from '../types';
import { PRICE_PER_ACRE } from '../constants';

// MOCK DATA - To be replaced by Firestore
const initialFarmers: User[] = [
 { id: 'user_1', name: 'Balwinder Singh', phone: '9876543210', email: 'balwinder@test.com', profilePicture: null, role: 'farmer' },
  { id: 'user_2', name: 'Sukhdeep Kaur', phone: '9123456789', email: 'sukhdeep@test.com', profilePicture: null, role: 'farmer' },
  { id: 'user_3', name: 'Manpreet Gill', phone: '9988776655', email: 'manpreet@test.com', profilePicture: null, role: 'farmer' },
];
const initialProvider: Provider = {
    id: 'provider_1',
    name: 'AeroSpray Dynamics',
    phone: '7095767348',
    email: 'provider@aerospray.com',
    role: 'provider',
    isVerified: true,
    droneModel: 'AG-250 Agriculture Drone',
    droneSpecs: {
        'Tank Capacity': '25 Liters',
        'Flight Time': '20-25 mins',
        'Spray Width': '6-8 meters',
        'Camera': '4K FPV Camera'
    },
    upiName: 'AeroSpray Dynamics Pvt Ltd',
    upiId: 'aerospray@okhdfcbank',
    qrCodeImage: null,
    totpEnrolled: false, // MFA not set up initially
    totpSecret: 'NB2W45DFOJZW453OFZSXE33N' // Simulated secret
};

const initialBookings: Booking[] = [
  {
    id: 'booking_1', farmerId: 'user_1', providerId: 'provider_1', acres: 10, crop: 'Rice', cost: 5000,
    paymentMode: PaymentModeEnum.UPI, status: BookingStatusEnum.Completed, bookingDate: new Date(Date.now() - 86400000 * 2).toISOString(), preferredSprayDate: '2023-10-26', sprayDate: '2023-10-26',
    media: [{ url: 'https://picsum.photos/seed/drone1/800/600', type: 'image' }, { url: 'https://picsum.photos/seed/drone2/800/600', type: 'image' }],
    rating: 5, review: 'Excellent and timely service. The drone coverage was perfect. Highly recommended!',
    mapArea: [
        { lat: 16.855, lng: 81.53 },
        { lat: 16.858, lng: 81.53 },
        { lat: 16.858, lng: 81.535 },
        { lat: 16.855, lng: 81.535 },
    ],
  },
];

type BookingDefaults = { acres?: number };

interface AppDataContextType {
  role: Role;
  farmer: User | null;
  provider: Provider;
  bookings: Booking[];
  providerAvailability: { available: boolean; reason: string };
  notifications: Notification[];
  animationState: Record<string, AnimationState>;
  isBookingModalOpen: boolean;
  bookingModalDefaults: BookingDefaults | null;
  activeDetailBooking: Booking | null;
  providerDashboardView: 'list' | 'calendar';
  conversation: ConversationTurn[];
  currentCanvas: React.ReactNode | null;

  selectRole: (role: 'farmer' | 'provider' | null) => void;
  
  getFarmerById: (farmerId: string) => User | undefined;
  addBooking: (acres: number, crop: string, paymentMode: PaymentMode, preferredSprayDate: string, mapArea: { lat: number, lng: number }[] | null) => void;
  updateBookingStatus: (bookingId: string, status: BookingStatus) => void;
  cancelBooking: (bookingId: string) => void;
  uploadMedia: (bookingId: string, file: File) => void;
  setProviderAvailability: (available: boolean, reason: string) => void;
  markNotificationsAsRead: () => void;
  clearNotifications: () => void;
  updateFarmerProfilePicture: (picture: string | null) => void;
  updateAnimationState: (bookingId: string, state: AnimationState) => void;
  rateBooking: (bookingId: string, rating: number, review: string) => void;
  updateProviderUpiDetails: (name: string, id: string) => void;
  updateProviderQrCode: (qrCode: string | null) => void;
  openBookingModal: (defaults?: BookingDefaults) => void;
  closeBookingModal: () => void;
  setActiveDetailBooking: (booking: Booking | null) => void;
  setProviderDashboardView: (view: 'list' | 'calendar') => void;
  addToConversation: (turn: Omit<ConversationTurn, 'id'>) => void;
  setCurrentCanvas: (content: React.ReactNode | null) => void;
}

const AppDataContext = createContext<AppDataContextType | undefined>(undefined);

export const AppDataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [role, setRole] = useState<Role>(null);
  const [farmer, setFarmer] = useState<User | null>(null);
  const [farmers, setFarmers] = useState<User[]>(initialFarmers);
  const [provider, setProvider] = useState<Provider>(initialProvider);
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);
  const [providerAvailability, setProviderAvailability] = useState({ available: true, reason: '' });
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [animationState, setAnimationState] = useState<Record<string, AnimationState>>({});
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [bookingModalDefaults, setBookingModalDefaults] = useState<BookingDefaults | null>(null);
  const [activeDetailBooking, setActiveDetailBooking] = useState<Booking | null>(null);
  const [providerDashboardView, setProviderDashboardView] = useState<'list' | 'calendar'>('list');
  const [conversation, setConversation] = useState<ConversationTurn[]>([]);
  const [currentCanvas, setCurrentCanvas] = useState<React.ReactNode | null>(null);

  const selectRole = useCallback((selectedRole: 'farmer' | 'provider' | null) => {
    setRole(selectedRole);
    if (selectedRole === 'farmer') {
      setFarmer(farmers[0]);
    } else {
      setFarmer(null);
    }
  }, [farmers]);

  const openBookingModal = useCallback((defaults?: BookingDefaults) => {
    setBookingModalDefaults(defaults || null);
    setIsBookingModalOpen(true);
  }, []);
  const closeBookingModal = useCallback(() => setIsBookingModalOpen(false), []);
  
  const addToConversation = useCallback((turn: Omit<ConversationTurn, 'id'>) => {
    setConversation(prev => [...prev, { ...turn, id: Date.now() + Math.random() }]);
  }, []);

  const getFarmerById = useCallback((farmerId: string) => farmers.find(f => f.id === farmerId), [farmers]);

  const addNotification = useCallback((farmerId: string, bookingId: string, message: string) => {
    const newNotification: Notification = {
      id: `notif_${Date.now()}`, farmerId, bookingId, message, timestamp: new Date().toISOString(), read: false,
    };
    setNotifications(prev => [newNotification, ...prev]);
  }, []);

  const addBooking = useCallback((acres: number, crop: string, paymentMode: PaymentMode, preferredSprayDate: string, mapArea: { lat: number, lng: number }[] | null) => {
    if (!farmer) return;
    const newBooking: Booking = {
      id: `booking_${Date.now()}`, farmerId: farmer.id, providerId: provider.id, acres, crop, cost: acres * PRICE_PER_ACRE, paymentMode,
      status: BookingStatusEnum.Pending, bookingDate: new Date().toISOString(), preferredSprayDate, sprayDate: null, media: [],
      rating: undefined, review: undefined, mapArea,
    };
    setBookings(prev => [newBooking, ...prev]);
  }, [farmer, provider.id]);

  const updateBookingStatus = useCallback((bookingId: string, status: BookingStatus) => {
     setBookings(prev => {
        const newBookings = prev.map(b => (b.id === bookingId ? { ...b, status } : b));
        const updatedBooking = newBookings.find(b => b.id === bookingId);
        if (updatedBooking) {
            const message = `Your booking #${bookingId.slice(-6)} for ${updatedBooking.acres} acres is now "${status}".`;
            addNotification(updatedBooking.farmerId, updatedBooking.id, message);
        }
        return newBookings;
    });
  }, [addNotification]);
  
  const rateBooking = useCallback((bookingId: string, rating: number, review: string) => {
      setBookings(prev => prev.map(b => (b.id === bookingId ? {...b, rating, review} : b)));
  }, []);

  const cancelBooking = useCallback((bookingId: string) => {
    updateBookingStatus(bookingId, BookingStatusEnum.Cancelled);
  }, [updateBookingStatus]);
  
  const uploadMedia = useCallback((bookingId: string, file: File) => {
     const reader = new FileReader();
        reader.onload = (e) => {
            const dataUrl = e.target?.result as string;
            if (dataUrl) {
                 const type: 'image' | 'video' | 'audio' = file.type.startsWith('image/')
                    ? 'image'
                    : file.type.startsWith('video/')
                    ? 'video'
                    : 'audio';
                setBookings(prev =>
                    prev.map(b => (b.id === bookingId ? { ...b, media: [...b.media, { url: dataUrl, type }] } : b))
                );
            }
        };
        reader.readAsDataURL(file);
  }, []);
  
  const handleSetProviderAvailability = useCallback((available: boolean, reason: string) => {
    setProviderAvailability({ available, reason });
  }, []);
  
  const markNotificationsAsRead = useCallback(() => {
    if (!farmer) return;
    setNotifications(prev => prev.map(n => n.farmerId === farmer.id ? {...n, read: true} : n));
  }, [farmer]);

  const clearNotifications = useCallback(() => {
    if (!farmer) return;
    setNotifications(prev => prev.filter(n => n.farmerId !== farmer.id));
  }, [farmer]);

  const updateFarmerProfilePicture = useCallback((picture: string | null) => {
    if (!farmer) return;
    const farmerId = farmer.id;
    setFarmers(prevFarmers => 
        prevFarmers.map((f) => 
            f.id === farmerId ? { ...f, profilePicture: picture } : f
        )
    );
    setFarmer(f => f ? { ...f, profilePicture: picture } : null);
  }, [farmer]);

  const updateAnimationState = useCallback((bookingId: string, state: AnimationState) => {
    setAnimationState(prev => ({ ...prev, [bookingId]: state }));
  }, []);

  const updateProviderUpiDetails = useCallback((name: string, id: string) => {
      setProvider(prev => ({ ...prev, upiName: name, upiId: id }));
  }, []);
  
  const updateProviderQrCode = useCallback((qrCode: string | null) => {
      setProvider(prev => ({...prev, qrCodeImage: qrCode }));
  }, []);

  useEffect(() => {
    const PENDING_TIMEOUT_MS = 2 * 60 * 1000; 
    const intervalId = setInterval(() => {
      const now = Date.now();
      let bookingsWereChanged = false;
      const updatedBookings = bookings.map(b => {
        if (b.status === BookingStatusEnum.Pending) {
          const bookingTimestamp = new Date(b.bookingDate).getTime();
          if (now - bookingTimestamp > PENDING_TIMEOUT_MS) {
            bookingsWereChanged = true;
            addNotification(b.farmerId, b.id, `Booking #${b.id.slice(-6)} expired due to no response and was cancelled.`);
            return { ...b, status: BookingStatusEnum.Cancelled };
          }
        }
        return b;
      });
      if (bookingsWereChanged) { setBookings(updatedBookings); }
    }, 60000);
    return () => clearInterval(intervalId);
  }, [bookings, addNotification]);

  const value = useMemo(() => ({
    role, farmer, provider, bookings, providerAvailability, notifications, animationState,
    isBookingModalOpen, bookingModalDefaults, activeDetailBooking, providerDashboardView,
    conversation, currentCanvas,
    selectRole,
    getFarmerById, addBooking, updateBookingStatus, cancelBooking, uploadMedia, rateBooking, updateProviderUpiDetails,
    updateProviderQrCode, setProviderAvailability: handleSetProviderAvailability, markNotificationsAsRead,
    clearNotifications, updateFarmerProfilePicture, updateAnimationState,
    openBookingModal, closeBookingModal, setActiveDetailBooking, setProviderDashboardView,
    addToConversation, setCurrentCanvas,
  }), [
      role, farmer, provider, bookings, providerAvailability, notifications, animationState,
      isBookingModalOpen, bookingModalDefaults, activeDetailBooking, providerDashboardView,
      conversation, currentCanvas,
      selectRole,
      getFarmerById, addBooking, updateBookingStatus, cancelBooking, uploadMedia, rateBooking, updateProviderUpiDetails,
      updateProviderQrCode, handleSetProviderAvailability, markNotificationsAsRead, clearNotifications, updateFarmerProfilePicture, updateAnimationState,
      openBookingModal, closeBookingModal, setActiveDetailBooking,
  ]);

  return React.createElement(AppDataContext.Provider, { value: value as AppDataContextType }, children);
};

export const useAppData = () => {
  const context = useContext(AppDataContext);
  if (context === undefined) {
    throw new Error('useAppData must be used within an AppDataProvider');
  }
  return context;
};
