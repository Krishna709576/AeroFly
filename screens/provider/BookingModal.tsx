
import React, { useState, useEffect, useCallback } from 'react';
import { useAppData } from '../../hooks/useAppData';
import { Modal } from '../../components/Modal';
import { Button } from '../../components/Button';
import type { PaymentMode } from '../../types';
import { PaymentMode as PaymentModeEnum } from '../../types';
import { PRICE_PER_ACRE } from '../../constants';
import { SunIcon, CloudIcon, RainIcon, WindIcon, MapIcon, CheckIcon, XIcon, LeafIcon } from '../../components/icons';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { useLocalization } from '../../i18n/LanguageProvider';
import { UpiPaymentModal } from '../farmer/UpiPaymentModal';
import { MapSelectionModal } from '../farmer/MapSelectionModal';

type MapArea = { lat: number; lng: number }[] | null;
type MapSelectionState = 'pending' | 'skipped' | 'drawn';

// Simulated Realtime Weather Data based on date
const getWeatherForDate = (dateString: string) => {
    const date = new Date(dateString);
    const day = date.getDay();
    // Simple deterministic pseudo-random generator based on date
    const seed = date.getDate() + date.getMonth();
    
    const conditions = ['Sunny', 'Cloudy', 'Partly Cloudy', 'Windy'];
    const condition = conditions[seed % conditions.length];
    
    let temp = 28 + (seed % 8); // 28-36 degrees
    let wind = 5 + (seed % 15); // 5-20 km/h
    let rainChance = (seed * 7) % 30; // 0-30%

    // If "Rainy" season logic simulation
    if (date.getMonth() >= 6 && date.getMonth() <= 8) { // July-Sept
        if (seed % 3 === 0) {
            return { condition: 'Rainy', temp: temp - 4, wind: wind + 5, rain: 60 + (seed % 30) };
        }
    }

    return { condition, temp, wind, rain: rainChance };
};


const WeatherForecast: React.FC<{ date: string }> = ({ date }) => {
    const { t } = useLocalization();
    const weather = getWeatherForDate(date);
    
    let Icon = SunIcon;
    let iconColor = "text-yellow-500";
    
    if (weather.condition === 'Cloudy' || weather.condition === 'Partly Cloudy') {
        Icon = CloudIcon;
        iconColor = "text-slate-400";
    } else if (weather.condition === 'Rainy') {
        Icon = RainIcon;
        iconColor = "text-blue-500";
    } else if (weather.condition === 'Windy') {
        Icon = WindIcon;
        iconColor = "text-slate-500";
    }

    return (
        <div className="bg-slate-700/50 p-4 rounded-lg border border-slate-600 flex items-center justify-between">
            <div>
                <h4 className="text-sm font-medium text-textSecondary">{t('weatherFor')} {new Date(date).toLocaleDateString()}</h4>
                <div className="flex items-center space-x-2 mt-1">
                    <span className="text-2xl font-bold text-textPrimary">{weather.temp}°C</span>
                    <span className="text-sm text-textPrimary">{t(weather.condition)}</span>
                </div>
                <div className="flex items-center space-x-4 mt-2 text-xs text-textSecondary">
                    <span className="flex items-center"><WindIcon className="w-3 h-3 mr-1" /> {weather.wind} km/h</span>
                    <span className="flex items-center"><CloudIcon className="w-3 h-3 mr-1" /> {weather.rain}% Rain</span>
                </div>
            </div>
            <Icon className={`w-12 h-12 ${iconColor}`} />
        </div>
    );
};


export const BookingModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
    const { addBooking, bookingModalDefaults } = useAppData();
    const { t, language } = useLocalization();
    const today = new Date().toISOString().split('T')[0];
    
    const [acres, setAcres] = useState<string>('10'); // Changed to string for manual input
    const [crop, setCrop] = useState<string>('Rice');
    const [customCrop, setCustomCrop] = useState('');
    const [paymentMode, setPaymentMode] = useState<PaymentMode>(PaymentModeEnum.Cash);
    const [preferredSprayDate, setPreferredSprayDate] = useState(today);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [isUpiModalOpen, setIsUpiModalOpen] = useState(false);
    const [isMapModalOpen, setIsMapModalOpen] = useState(false);
    const [mapArea, setMapArea] = useState<MapArea>(null);
    const [mapSelectionState, setMapSelectionState] = useState<MapSelectionState>('pending');
    
    useEffect(() => {
        if (isOpen) {
            // Reset to defaults when modal opens
            setAcres(bookingModalDefaults?.acres?.toString() || '10');
            setPaymentMode(PaymentModeEnum.Cash);
            setPreferredSprayDate(today);
            setMapArea(null);
            setMapSelectionState('pending');
            setCrop('Rice');
            setCustomCrop('');
        }
    }, [isOpen, bookingModalDefaults]);

    const handleReviewBooking = useCallback(() => {
        if (paymentMode === PaymentModeEnum.UPI) {
            setIsUpiModalOpen(true);
        } else {
            setIsConfirmModalOpen(true);
        }
    }, [paymentMode]);
    
    const handleFinalConfirmation = useCallback(() => {
        if (!preferredSprayDate) return;
        const finalCrop = crop === 'Other' ? customCrop : crop;
        const finalAcres = parseFloat(acres);
        if (isNaN(finalAcres) || finalAcres <= 0) return;

        addBooking(finalAcres, finalCrop, paymentMode, preferredSprayDate, mapArea);
        setIsConfirmModalOpen(false);
        setIsUpiModalOpen(false);
        onClose();
    }, [addBooking, acres, crop, customCrop, paymentMode, preferredSprayDate, mapArea, onClose]);
    
    const handleMapSave = (area: { lat: number; lng: number }[], calculatedAcres: number) => {
        setMapArea(area);
        setAcres(calculatedAcres.toFixed(2));
        setMapSelectionState('drawn');
        setIsMapModalOpen(false);
    };

    const paymentOptions = Object.values(PaymentModeEnum);
    const commonCrops = ['Rice', 'Wheat', 'Cotton', 'Sugarcane', 'Maize', 'Chili', 'Turmeric', 'Other'];

    return (
        <>
            <Modal
                isOpen={isOpen}
                onClose={onClose}
                title={t('bookServiceTitle')}
                footer={
                    <Button onClick={handleReviewBooking} disabled={!preferredSprayDate || !acres || parseFloat(acres) <= 0}>
                        {t('reviewAndConfirm', {cost: (parseFloat(acres || '0') * PRICE_PER_ACRE).toLocaleString('en-IN')})}
                    </Button>
                }
            >
                <div className="space-y-6">
                    {/* Date Selection First to drive weather */}
                    <div>
                        <label htmlFor="spray-date" className="block text-sm font-medium text-textSecondary mb-2">
                            {t('preferredSprayDate')}
                        </label>
                        <input
                            id="spray-date"
                            type="date"
                            value={preferredSprayDate}
                            min={today}
                            onChange={(e) => setPreferredSprayDate(e.target.value)}
                            className="w-full p-2 bg-slate-700 border border-slate-500 rounded-lg focus:ring-primary focus:border-primary text-textPrimary"
                            required
                        />
                    </div>

                    <WeatherForecast date={preferredSprayDate} />
                    
                    <div>
                        <h4 className="text-sm font-medium text-textPrimary mb-2">{t('farmArea')}</h4>
                         {mapSelectionState === 'pending' && (
                            <div className="grid grid-cols-2 gap-2">
                                <Button variant="secondary" onClick={() => setIsMapModalOpen(true)} leftIcon={<MapIcon className="w-5 h-5"/>}>
                                    {t('openMap')}
                                </Button>
                                <Button variant="neutral" onClick={() => setMapSelectionState('skipped')}>
                                    {t('skipMap')}
                                </Button>
                            </div>
                        )}
                        {mapSelectionState === 'drawn' && (
                             <div className="flex items-center justify-between p-3 rounded-lg bg-green-900/50 text-green-300 border border-green-700">
                                <div className="flex items-center space-x-2 font-semibold">
                                   <CheckIcon className="w-5 h-5"/>
                                   <span>{t('areaSelected')}</span>
                                </div>
                                <button onClick={() => setIsMapModalOpen(true)} className="text-sm font-semibold hover:underline">{t('edit')}</button>
                            </div>
                        )}
                         {mapSelectionState === 'skipped' && (
                            <div className="flex items-center justify-between p-3 rounded-lg bg-yellow-900/50 text-yellow-300 border border-yellow-700">
                               <div className="flex items-center space-x-2">
                                   <XIcon className="w-5 h-5"/>
                                   <span className="text-sm">{t('mapSkipped')}</span>
                                </div>
                                <button onClick={() => setIsMapModalOpen(true)} className="text-sm font-semibold hover:underline">{t('openMap')}</button>
                            </div>
                        )}
                    </div>
                
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="acres" className="block text-sm font-medium text-textSecondary mb-1">
                               {t('acresToSpray')}
                            </label>
                            <div className="relative">
                                <input
                                    id="acres"
                                    type="number"
                                    step="0.1"
                                    min="0.1"
                                    value={acres}
                                    onChange={(e) => setAcres(e.target.value)}
                                    className="w-full p-2 bg-slate-700 border border-slate-500 rounded-lg focus:ring-primary focus:border-primary text-textPrimary"
                                    placeholder="10"
                                />
                                <span className="absolute right-3 top-2 text-textSecondary text-sm font-semibold">Acres</span>
                            </div>
                        </div>
                        <div>
                            <label htmlFor="crop" className="block text-sm font-medium text-textSecondary mb-1">
                                {t('selectCrop')}
                            </label>
                            <select
                                id="crop"
                                value={crop}
                                onChange={(e) => setCrop(e.target.value)}
                                className="w-full p-2 bg-slate-700 border border-slate-500 rounded-lg focus:ring-primary focus:border-primary text-textPrimary"
                            >
                                {commonCrops.map(c => <option key={c} value={c}>{t(c)}</option>)}
                            </select>
                        </div>
                    </div>

                    {crop === 'Other' && (
                        <div>
                            <label htmlFor="custom-crop" className="block text-sm font-medium text-textSecondary mb-1">
                                {t('enterCropName')}
                            </label>
                            <input
                                id="custom-crop"
                                type="text"
                                value={customCrop}
                                onChange={(e) => setCustomCrop(e.target.value)}
                                className="w-full p-2 bg-slate-700 border border-slate-500 rounded-lg focus:ring-primary focus:border-primary text-textPrimary"
                                placeholder="e.g. Tobacco"
                            />
                        </div>
                    )}

                    <div>
                        <h4 className="text-sm font-medium text-textSecondary mb-2">{t('paymentMode')}</h4>
                        <div className="grid grid-cols-2 gap-2">
                            {paymentOptions.map(mode => (
                                <button
                                    key={mode}
                                    onClick={() => setPaymentMode(mode)}
                                    className={`p-3 text-center rounded-lg border-2 transition-colors ${
                                        paymentMode === mode
                                            ? 'border-primary bg-primary/20 text-primary-light font-semibold'
                                            : 'border-slate-600 hover:border-slate-500 text-textSecondary'
                                    }`}
                                >
                                    {mode}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </Modal>
            <ConfirmationModal
                isOpen={isConfirmModalOpen}
                onClose={() => setIsConfirmModalOpen(false)}
                onConfirm={handleFinalConfirmation}
                title={t('confirmBookingTitle')}
                message={
                    <div className="space-y-3 text-left">
                        <p className="font-medium text-textPrimary">{t('reviewBookingDetails')}</p>
                        <ul className="space-y-1 rounded-lg bg-slate-800 p-4 border border-slate-700 text-textSecondary">
                            <li><strong>{t('acresToSpray')}</strong> <span className="font-semibold text-textPrimary">{acres}</span></li>
                            <li><strong>{t('crop')}</strong> <span className="font-semibold text-textPrimary">{crop === 'Other' ? customCrop : crop}</span></li>
                            {mapSelectionState === 'drawn' && <li><strong>{t('farmArea')}</strong> <span className="font-semibold text-green-400">Mapped</span></li>}
                            <li><strong>{t('preferredSprayDate')}</strong> <span className="font-semibold text-textPrimary">{new Date(preferredSprayDate).toLocaleDateString(language === 'te' ? 'te-IN' : 'en-IN')}</span></li>
                            <li><strong>{t('estimatedCost')}</strong> <span className="font-semibold text-textPrimary">₹{(parseFloat(acres) * PRICE_PER_ACRE).toLocaleString('en-IN')}</span></li>
                            <li><strong>{t('paymentMode')}</strong> <span className="font-semibold text-textPrimary">{paymentMode}</span></li>
                        </ul>
                        <p className="text-xs text-textSecondary/70">{t('schedulingDisclaimer')}</p>
                    </div>
                }
                confirmText={t('placeBooking')}
            />
            <UpiPaymentModal
                isOpen={isUpiModalOpen}
                onClose={() => setIsUpiModalOpen(false)}
                onPaymentSuccess={handleFinalConfirmation}
                cost={parseFloat(acres) * PRICE_PER_ACRE}
            />
            <MapSelectionModal
                isOpen={isMapModalOpen}
                onClose={() => setIsMapModalOpen(false)}
                onSave={handleMapSave}
                initialArea={mapArea}
            />
        </>
    );
};
