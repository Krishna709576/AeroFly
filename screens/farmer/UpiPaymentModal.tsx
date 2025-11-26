
import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/Modal';
import { Button } from '../../components/Button';
import { useLocalization } from '../../i18n/LanguageProvider';
import { QrCodeIcon, LoaderIcon, CheckIcon, ClipboardIcon } from '../../components/icons';
import { useAppData } from '../../hooks/useAppData';

interface UpiPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess: () => void;
  cost: number;
}

type PaymentStatus = 'waiting' | 'success';

export const UpiPaymentModal: React.FC<UpiPaymentModalProps> = ({ isOpen, onClose, onPaymentSuccess, cost }) => {
  const { t } = useLocalization();
  const { provider } = useAppData();
  const [status, setStatus] = useState<PaymentStatus>('waiting');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStatus('waiting');
      setCopied(false);
    }
  }, [isOpen]);

  useEffect(() => {
    let confirmationTimer: ReturnType<typeof setTimeout>;
    if (status === 'success') {
      // After showing success message, trigger the final confirmation and close the modal
      confirmationTimer = setTimeout(() => {
        onPaymentSuccess();
      }, 2000); // Wait 2 seconds
    }
    return () => clearTimeout(confirmationTimer);
  }, [status, onPaymentSuccess]);

  const handleCopyToClipboard = () => {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(provider.upiId).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    }
  };

  const handleSimulatePayment = () => {
    setStatus('success');
  };

  const upiIntentLink = `upi://pay?pa=${provider.upiId}&pn=${encodeURIComponent(provider.upiName)}&am=${cost}&cu=INR`;

  const renderContent = () => {
    if (status === 'waiting') {
      return (
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="p-3 border-2 border-dashed border-slate-500 rounded-lg bg-white w-48 h-48 flex items-center justify-center">
            {provider.qrCodeImage ? (
                <img src={provider.qrCodeImage} alt="UPI QR Code" className="w-full h-full object-contain" />
            ) : (
                <QrCodeIcon className="w-40 h-40 text-slate-800" />
            )}
          </div>
          <p className="text-sm text-textSecondary">{t('scanToPay')}</p>

          <div className="w-full p-4 bg-slate-800 rounded-lg border border-slate-700 text-left space-y-3">
            <div>
              <p className="text-xs text-textSecondary">{t('payingTo')}</p>
              <p className="font-semibold text-lg text-textPrimary">{provider.upiName}</p>
            </div>
            <div>
              <p className="text-xs text-textSecondary">{t('upiId')}</p>
              <div className="flex items-center justify-between">
                <p className="text-sm font-mono text-secondary-light">{provider.upiId}</p>
                <button onClick={handleCopyToClipboard} className="text-sm font-semibold text-secondary-light hover:text-secondary flex items-center transition-colors px-2 py-1 rounded-md -mr-2">
                  {copied ? (
                    <>
                      <CheckIcon className="w-4 h-4 mr-1 text-green-400" /> <span className="text-green-400">{t('copied')}</span>
                    </>
                  ) : (
                    <>
                      <ClipboardIcon className="w-4 h-4 mr-1" /> {t('copy')}
                    </>
                  )}
                </button>
              </div>
            </div>
            <div className="border-t border-slate-700 pt-3">
              <p className="text-xs text-textSecondary">{t('amount')}</p>
              <p className="text-2xl font-bold text-textPrimary">₹{cost.toLocaleString('en-IN')}</p>
            </div>
          </div>
          
          <a href={upiIntentLink} className="w-full block" target="_blank" rel="noopener noreferrer">
            <Button variant="secondary" className="w-full">
              {t('payWithUpi')}
            </Button>
          </a>
          <p className="text-xs text-textSecondary/70 -mt-3">{t('worksOnMobile')}</p>

          <div className="flex items-center space-x-2 text-textPrimary font-semibold pt-2">
            <LoaderIcon className="w-5 h-5 animate-spin" />
            <span>{t('waitingForPayment')}</span>
          </div>

          <div className="w-full pt-2">
              <Button onClick={handleSimulatePayment} variant="neutral" className="w-full">
                {t('simulatePayment')}
              </Button>
              <p className="text-xs text-textSecondary/70 mt-2">{t('forDesktopDemo')}</p>
          </div>
        </div>
      );
    }

    if (status === 'success') {
      return (
        <div className="flex flex-col items-center text-center space-y-4 py-8">
            <div className="w-20 h-20 bg-green-900/50 rounded-full flex items-center justify-center">
                <CheckIcon className="w-12 h-12 text-green-400" />
            </div>
            <h3 className="text-2xl font-bold text-green-400">{t('paymentSuccessful')}</h3>
            <p className="text-textSecondary">{t('bookingConfirmedShortly')}</p>
        </div>
      );
    }

    return null;
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('upiPaymentTitle')}
      wrapperClassName="z-[80]"
      footer={
        status === 'waiting' ? (
          <Button variant="danger" onClick={onClose}>{t('cancelPayment')}</Button>
        ) : null
      }
    >
      {renderContent()}
    </Modal>
  );
};
