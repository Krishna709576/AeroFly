
import React, { useState, useRef, useEffect } from 'react';
import { Modal } from '../../components/Modal';
import { Button } from '../../components/Button';
import { useAppData } from '../../hooks/useAppData';
import { UploadIcon, TrashIcon, PlusIcon, XIcon as MinusIcon } from '../../components/icons';

const CROP_DIMENSION = 200;

export const ProfilePictureModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
    const { farmer, updateFarmerProfilePicture } = useAppData();
    const [imageSrc, setImageSrc] = useState<string | null>(null);
    const [zoom, setZoom] = useState(1);
    const [minZoom, setMinZoom] = useState(0.1);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const dragStart = useRef({ x: 0, y: 0 });
    const imageRef = useRef<HTMLImageElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    
    useEffect(() => {
        if (isOpen) {
            setImageSrc(farmer.profilePicture || null);
            setZoom(1);
            setMinZoom(0.1);
            setOffset({ x: 0, y: 0 });
        }
    }, [isOpen, farmer.profilePicture]);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const loadedImageSrc = e.target?.result as string;
                
                const img = new Image();
                img.onload = () => {
                    const { naturalWidth, naturalHeight } = img;
                    // FIX: This now calculates the zoom level needed to make the SHORTEST side of the image
                    // fit the crop area, ensuring the image fills the circular preview.
                    const newMinZoom = CROP_DIMENSION / Math.min(naturalWidth, naturalHeight);
                    
                    setMinZoom(newMinZoom);
                    // FIX: The initial zoom is set to this new minimum, so the image appears correctly sized.
                    setZoom(newMinZoom);
                    setOffset({ x: 0, y: 0 });
                    setImageSrc(loadedImageSrc);
                };
                img.src = loadedImageSrc;
            };
            reader.readAsDataURL(file);
        }
    };

    const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!imageSrc) return;
        setIsDragging(true);
        dragStart.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (isDragging && imageRef.current) {
            const newX = e.clientX - dragStart.current.x;
            const newY = e.clientY - dragStart.current.y;
            
            const { naturalWidth, naturalHeight } = imageRef.current;
            const scaledWidth = naturalWidth * zoom;
            const scaledHeight = naturalHeight * zoom;
            
            const maxX = Math.max(0, (scaledWidth - CROP_DIMENSION) / 2);
            const maxY = Math.max(0, (scaledHeight - CROP_DIMENSION) / 2);

            setOffset({
                x: Math.max(-maxX, Math.min(maxX, newX)),
                y: Math.max(-maxY, Math.min(maxY, newY)),
            });
        }
    };

    const handleMouseUp = () => setIsDragging(false);

    const handleSave = () => {
        if (!imageSrc) { // handles removing the picture
            updateFarmerProfilePicture(null);
            onClose();
            return;
        }

        if (!imageRef.current || !canvasRef.current) {
            onClose();
            return;
        }

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const img = imageRef.current;
        const finalSize = CROP_DIMENSION;
        canvas.width = finalSize;
        canvas.height = finalSize;

        const scaledWidth = img.naturalWidth * zoom;
        const scaledHeight = img.naturalHeight * zoom;
        
        const centerX = scaledWidth / 2;
        const centerY = scaledHeight / 2;
        
        const sourceX = (centerX - finalSize / 2 - offset.x) / zoom;
        const sourceY = (centerY - finalSize / 2 - offset.y) / zoom;
        const sourceSize = finalSize / zoom;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        ctx.beginPath();
        ctx.arc(finalSize / 2, finalSize / 2, finalSize / 2, 0, Math.PI * 2, true);
        ctx.closePath();
        ctx.clip();
        
        ctx.drawImage(img, sourceX, sourceY, sourceSize, sourceSize, 0, 0, finalSize, finalSize);

        updateFarmerProfilePicture(canvas.toDataURL('image/webp', 0.9));
        onClose();
    };


    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Update Profile Picture"
            footer={<Button onClick={handleSave}>Save Picture</Button>}
        >
            <div className="flex flex-col items-center space-y-4">
                <p className="text-sm text-center text-gray-500">Drag to position and use slider to zoom.</p>
                <div
                    className="w-52 h-52 bg-gray-200 flex items-center justify-center relative cursor-grab overflow-hidden rounded-full"
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                >
                    {imageSrc && (
                        <img
                            ref={imageRef}
                            src={imageSrc}
                            alt="Profile preview"
                            className="absolute max-w-none max-h-none select-none"
                            style={{
                                left: '50%',
                                top: '50%',
                                transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                                transition: isDragging ? 'none' : 'transform 0.1s ease-out',
                                cursor: isDragging ? 'grabbing' : 'grab',
                            }}
                            draggable="false"
                        />
                    )}
                    {/* Circular Overlay to guide the user */}
                    <div 
                        className="absolute inset-0 shadow-[0_0_0_9999px_rgba(255,255,255,0.7)] rounded-full box-content"
                        style={{ pointerEvents: 'none' }}
                    ></div>
                </div>

                <div className="w-full max-w-xs flex items-center space-x-2">
                    <MinusIcon className="w-5 h-5 text-gray-500"/>
                    <input
                        type="range"
                        min={minZoom}
                        max="3"
                        step="0.01"
                        value={zoom}
                        onChange={(e) => setZoom(parseFloat(e.target.value))}
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary"
                        disabled={!imageSrc}
                    />
                    <PlusIcon className="w-5 h-5 text-gray-500"/>
                </div>

                <canvas ref={canvasRef} width={CROP_DIMENSION} height={CROP_DIMENSION} className="hidden" />
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/png, image/jpeg, image/webp"
                    className="hidden"
                />

                <div className="flex items-center space-x-2">
                    {/* Fix: Corrected typo from fileInput_ref to fileInputRef */}
                    <Button variant="secondary" onClick={() => fileInputRef.current?.click()} leftIcon={<UploadIcon className="w-5 h-5" />}>
                        Choose Image
                    </Button>
                    {imageSrc && <Button variant="danger" onClick={() => setImageSrc(null)} leftIcon={<TrashIcon className="w-5 h-5"/>}>Remove</Button>}
                </div>
            </div>
        </Modal>
    );
};