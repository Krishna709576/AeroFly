
import React from 'react';
import { XIcon } from './icons';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wrapperClassName?: string;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, footer, wrapperClassName }) => {
  if (!isOpen) return null;

  return (
    <div
      className={`fixed inset-0 bg-black bg-opacity-70 z-50 flex justify-center items-center ${wrapperClassName || ''}`}
      onClick={onClose}
    >
      <div
        className="bg-surface text-textPrimary rounded-lg shadow-xl w-full max-w-lg m-4 flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center p-4 border-b border-slate-600 flex-shrink-0">
          <h3 className="text-xl font-semibold text-textPrimary">{title}</h3>
          <button
            onClick={onClose}
            className="text-textSecondary hover:text-textPrimary"
          >
            <XIcon className="w-6 h-6" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
        {footer && <div className="p-4 border-t border-slate-600 flex justify-end space-x-2 flex-shrink-0">{footer}</div>}
      </div>
    </div>
  );
};
