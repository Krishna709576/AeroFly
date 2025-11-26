
import React, { useState } from 'react';
import { CameraIcon, UploadIcon, XIcon, PlayIcon, MusicIcon } from '../../components/icons';
import type { Booking, Role } from '../../types';
import { useLocalization } from '../../i18n/LanguageProvider';

interface MediaViewerProps {
    media: Booking['media'];
    role: Role;
    bookingId: string;
    onUpload?: () => void;
}

const UploadPlaceholder: React.FC<{ onClick?: () => void }> = ({ onClick }) => (
    <button
        onClick={onClick}
        className="relative flex flex-col items-center justify-center w-full h-full aspect-square rounded-lg border-2 border-dashed border-gray-300 text-gray-400 hover:border-primary hover:text-primary transition-colors"
        aria-label="Upload new media"
    >
        <UploadIcon className="w-10 h-10 mb-2" />
        <span className="text-sm font-semibold">Upload Media</span>
    </button>
);

const MediaItem: React.FC<{ item: Booking['media'][0], onClick: () => void, index: number }> = ({ item, onClick, index }) => {
    return (
        <button
            onClick={onClick}
            className="focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-lg relative group"
            aria-label={`View media ${index + 1}`}
        >
            {item.type === 'image' && (
                <img
                    src={item.url}
                    alt={`Spraying media ${index + 1}`}
                    className="rounded-lg object-cover aspect-square w-full h-full"
                />
            )}
            {item.type === 'video' && (
                <video
                    src={item.url}
                    className="rounded-lg object-cover aspect-square w-full h-full bg-black"
                />
            )}
            {item.type === 'audio' && (
                <div className="rounded-lg object-cover aspect-square w-full h-full bg-gray-200 flex items-center justify-center">
                    <MusicIcon className="w-12 h-12 text-gray-400" />
                </div>
            )}
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                {item.type === 'video' && <PlayIcon className="w-10 h-10 text-white" />}
                {item.type === 'audio' && <MusicIcon className="w-10 h-10 text-white" />}
            </div>
        </button>
    );
};


export const MediaViewer: React.FC<MediaViewerProps> = ({ media, role, onUpload, bookingId }) => {
    const { t } = useLocalization();
    const [viewingMedia, setViewingMedia] = useState<Booking['media'][0] | null>(null);

    return (
        <div>
            <h4 className="text-md font-semibold text-textPrimary mb-2 flex items-center">
                <CameraIcon className="w-5 h-5 mr-2 text-primary" />
                {t('droneFootage')}
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {media.map((item, index) => (
                    <MediaItem 
                        key={`${bookingId}-${index}`} 
                        item={item}
                        index={index}
                        onClick={() => setViewingMedia(item)} 
                    />
                ))}
                {role === 'provider' && <UploadPlaceholder onClick={onUpload} />}
            </div>
            
            {viewingMedia && (
                <div 
                    className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4 animate-fade-in" 
                    onClick={() => setViewingMedia(null)}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Media viewer"
                >
                    <button 
                        onClick={() => setViewingMedia(null)} 
                        className="absolute top-4 right-4 text-white p-2 bg-black/20 rounded-full hover:bg-black/50 transition-colors"
                        aria-label="Close media viewer"
                    >
                        <XIcon className="w-8 h-8"/>
                    </button>
                    <div onClick={(e) => e.stopPropagation()} className="max-w-full max-h-full">
                         {viewingMedia.type === 'image' && (
                            <img 
                                src={viewingMedia.url} 
                                alt="Full size media" 
                                className="max-w-full max-h-[90vh] rounded-lg shadow-2xl" 
                            />
                        )}
                        {viewingMedia.type === 'video' && (
                            <video 
                                src={viewingMedia.url} 
                                controls 
                                autoPlay
                                className="max-w-full max-h-[90vh] rounded-lg shadow-2xl" 
                            />
                        )}
                         {viewingMedia.type === 'audio' && (
                             <audio 
                                src={viewingMedia.url}
                                controls
                                autoPlay
                                className="rounded-lg shadow-2xl"
                            />
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};