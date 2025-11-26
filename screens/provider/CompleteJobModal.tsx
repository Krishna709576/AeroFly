
import React, { useState } from 'react';
import { Modal } from '../../components/Modal';
import { Button } from '../../components/Button';
import { useAppData } from '../../hooks/useAppData';
import { Booking } from '../../types';
import { UploadIcon, XIcon } from '../../components/icons';

interface UploadMediaModalProps {
    isOpen: boolean;
    onClose: () => void;
    booking: Booking;
}

const ImagePreview: React.FC<{ file: File, onRemove: () => void }> = ({ file, onRemove }) => {
    const [preview, setPreview] = useState<string | null>(null);
    
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
        setPreview(reader.result as string);
    };

    return (
        <div className="relative w-24 h-24 rounded-lg overflow-hidden group">
            {preview && <img src={preview} alt={file.name} className="w-full h-full object-cover"/>}
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <button onClick={onRemove} className="text-white bg-red-500/80 rounded-full p-1 hover:bg-red-500">
                    <XIcon className="w-5 h-5"/>
                </button>
            </div>
        </div>
    )
}

export const UploadMediaModal: React.FC<UploadMediaModalProps> = ({ isOpen, onClose, booking }) => {
    const { uploadMedia } = useAppData();
    const [files, setFiles] = useState<File[]>([]);
    const [isUploading, setIsUploading] = useState(false);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files) {
            setFiles(prev => [...prev, ...Array.from(event.target.files!)]);
        }
    };

    const removeFile = (index: number) => {
        setFiles(prev => prev.filter((_, i) => i !== index));
    };

    const handleUpload = () => {
        if (files.length === 0) {
            handleClose();
            return;
        }
        setIsUploading(true);
        files.forEach(file => {
            uploadMedia(booking.id, file);
        });
        
        // Give a moment for state to update before closing
        setTimeout(() => {
            setIsUploading(false);
            handleClose();
        }, 500);
    };
    
    // Clear state on close
    const handleClose = () => {
        setFiles([]);
        onClose();
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={handleClose}
            title="Upload Footage"
            wrapperClassName="z-[70]"
            footer={
                <Button onClick={handleUpload} disabled={isUploading || files.length === 0}>
                    {isUploading ? "Uploading..." : "Upload & Close"}
                </Button>
            }
        >
            <div className="space-y-4">
                <p className="text-sm text-gray-600">
                    Upload any images or videos from the drone spray. The farmer will be able to see them immediately.
                </p>
                <div>
                    <label htmlFor="file-upload-modal" className="w-full flex flex-col items-center px-4 py-6 bg-white text-blue rounded-lg shadow-md tracking-wide uppercase border border-blue cursor-pointer hover:bg-primary hover:text-white text-primary transition-colors">
                        <UploadIcon className="w-8 h-8"/>
                        <span className="mt-2 text-base leading-normal">Select Files</span>
                        <input id="file-upload-modal" type="file" multiple accept="image/*,video/mp4,audio/mpeg" className="hidden" onChange={handleFileChange} />
                    </label>
                </div>
                {files.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {files.map((file, index) => (
                           <ImagePreview key={`${file.name}-${index}`} file={file} onRemove={() => removeFile(index)} />
                        ))}
                    </div>
                )}
            </div>
        </Modal>
    );
};