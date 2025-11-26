
import React, { useState, useEffect } from 'react';
import { useAppData } from '../../hooks/useAppData';
import { Modal } from '../../components/Modal';
import { Button } from '../../components/Button';
import { UploadIcon, TrashIcon } from '../../components/icons';

export const ProviderSettingsModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
    const { provider, providerAvailability, setProviderAvailability, updateProviderUpiDetails, updateProviderQrCode } = useAppData();
    const [isAvailable, setIsAvailable] = useState(providerAvailability.available);
    const [reason, setReason] = useState(providerAvailability.reason);
    const [upiName, setUpiName] = useState(provider.upiName);
    const [upiId, setUpiId] = useState(provider.upiId);
    const [qrCode, setQrCode] = useState<string | null>(provider.qrCodeImage || null);

    useEffect(() => {
        if (isOpen) {
            setIsAvailable(providerAvailability.available);
            setReason(providerAvailability.reason);
            setUpiName(provider.upiName);
            setUpiId(provider.upiId);
            setQrCode(provider.qrCodeImage || null);
        }
    }, [providerAvailability, provider, isOpen]);

    const handleSave = () => {
        setProviderAvailability(isAvailable, isAvailable ? '' : reason);
        updateProviderUpiDetails(upiName, upiId);
        updateProviderQrCode(qrCode);
        onClose();
    };

    const handleQrCodeUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => setQrCode(e.target?.result as string);
            reader.readAsDataURL(file);
        }
    };
    
    const quickReasons = ['Weather issues', 'Drone maintenance', 'Personal unavailability'];
    const inputClasses = "mt-1 block w-full rounded-md bg-slate-700 border-slate-500 shadow-sm focus:border-primary focus:ring-primary sm:text-sm text-textPrimary";

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Service Availability Settings"
            footer={<Button onClick={handleSave}>Save Changes</Button>}
        >
            <div className="space-y-6">
                <div>
                    <h3 className="text-lg font-medium leading-6 text-textPrimary border-b border-slate-600 pb-2 mb-4">Availability</h3>
                    <div className="flex items-center space-x-3">
                        <label htmlFor="availability-toggle" className="font-medium text-textPrimary">Accepting Bookings:</label>
                        <button
                            type="button"
                            className={`${
                            isAvailable ? 'bg-primary' : 'bg-slate-600'
                            } relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2`}
                            role="switch"
                            aria-checked={isAvailable}
                            onClick={() => setIsAvailable(!isAvailable)}
                        >
                            <span
                            aria-hidden="true"
                            className={`${
                                isAvailable ? 'translate-x-5' : 'translate-x-0'
                            } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
                            />
                        </button>
                    </div>

                    {!isAvailable && (
                        <div className="mt-4">
                            <label htmlFor="reason" className="block text-sm font-medium text-textSecondary">Reason for Unavailability</label>
                            <input
                                type="text"
                                id="reason"
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                className={inputClasses}
                                placeholder="e.g., Drone under maintenance"
                            />
                            <div className="mt-2 flex flex-wrap gap-2">
                                {quickReasons.map(qReason => (
                                    <button 
                                        key={qReason}
                                        onClick={() => setReason(qReason)}
                                        className="px-2 py-1 text-xs bg-slate-700 text-textSecondary rounded-full hover:bg-slate-600"
                                    >
                                        {qReason}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
                <div>
                     <h3 className="text-lg font-medium leading-6 text-textPrimary border-b border-slate-600 pb-2 mb-4">Payment Details</h3>
                     <div className="space-y-4">
                        <div>
                            <label htmlFor="upiName" className="block text-sm font-medium text-textSecondary">Payee Name</label>
                             <input
                                type="text"
                                id="upiName"
                                value={upiName}
                                onChange={(e) => setUpiName(e.target.value)}
                                className={inputClasses}
                                placeholder="Your business or personal name"
                            />
                        </div>
                        <div>
                            <label htmlFor="upiId" className="block text-sm font-medium text-textSecondary">UPI ID</label>
                             <input
                                type="text"
                                id="upiId"
                                value={upiId}
                                onChange={(e) => setUpiId(e.target.value)}
                                className={inputClasses}
                                placeholder="yourname@bank"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-textSecondary">UPI QR Code</label>
                            <div className="mt-1 flex items-center space-x-4">
                                <div className="w-24 h-24 bg-slate-200 p-1 rounded-md flex items-center justify-center border border-slate-500">
                                    {qrCode ? (
                                        <img src={qrCode} alt="QR Code Preview" className="w-full h-full object-contain rounded"/>
                                    ) : (
                                        <span className="text-xs text-slate-500">No Image</span>
                                    )}
                                </div>
                                <div>
                                    <input type="file" accept="image/*" onChange={handleQrCodeUpload} className="hidden" id="qr-upload" />
                                    <Button variant="neutral" onClick={() => document.getElementById('qr-upload')?.click()} leftIcon={<UploadIcon className="w-4 h-4"/>}>
                                        Upload
                                    </Button>
                                    {qrCode && (
                                         <Button variant="danger" size="sm" onClick={() => setQrCode(null)} className="ml-2 !p-2">
                                            <TrashIcon className="w-4 h-4"/>
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>
                     </div>
                </div>
            </div>
        </Modal>
    );
};
