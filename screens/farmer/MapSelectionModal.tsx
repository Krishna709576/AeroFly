import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Modal } from '../../components/Modal';
import { Button } from '../../components/Button';
import type { LatLng, Map, Polygon, Polyline, CircleMarker } from 'leaflet';
import { LeafIcon, TrashIcon } from '../../components/icons';

interface MapSelectionModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (area: { lat: number; lng: number }[], acres: number) => void;
    initialArea?: { lat: number; lng: number }[] | null;
}

// Declare Leaflet to satisfy TypeScript since it is loaded from a CDN
declare const L: any;

// Polyfill for L.GeometryUtil.geodesicArea to fix runtime error.
// This function is part of the leaflet-geometryutil plugin, which is not included by default.
if (typeof L !== 'undefined' && L && !L.GeometryUtil) {
    L.GeometryUtil = {
        geodesicArea: function (latlngs: { lat: number; lng: number }[]): number {
            const R = 6378137; // Earth's radius in meters
            const d2r = Math.PI / 180;
            let area = 0.0;
            const n = latlngs.length;

            if (n > 2) {
                for (let i = 0; i < n; i++) {
                    const p1 = latlngs[i];
                    const p2 = latlngs[(i + 1) % n];
                    area += ((p2.lng - p1.lng) * d2r) * (2 + Math.sin(p1.lat * d2r) + Math.sin(p2.lat * d2r));
                }
                area = area * R * R / 2.0;
            }
            return Math.abs(area);
        },
    };
}


const LAKKAVARAM_COORDS: [number, number] = [16.855, 81.53];

export const MapSelectionModal: React.FC<MapSelectionModalProps> = ({ isOpen, onClose, onSave, initialArea }) => {
    const mapRef = useRef<Map | null>(null);
    const [points, setPoints] = useState<{ lat: number; lng: number }[]>([]);
    const [calculatedAcres, setCalculatedAcres] = useState<number | null>(null);
    const geoWatchIdRef = useRef<number | null>(null);
    const layersRef = useRef<{
        markers: CircleMarker[],
        line: Polyline | null,
        polygon: Polygon | null
    }>({ markers: [], line: null, polygon: null });

    const clearDrawing = useCallback(() => {
        if(mapRef.current) {
            // Fix: Refactored to directly access and remove layers, resolving a TypeScript error
            // where the layer type was not correctly inferred within the Object.values loop.
            layersRef.current.markers.forEach(marker => marker.remove());
            if (layersRef.current.line) {
                layersRef.current.line.remove();
            }
            if (layersRef.current.polygon) {
                layersRef.current.polygon.remove();
            }
        }
        layersRef.current = { markers: [], line: null, polygon: null };
        setPoints([]);
        setCalculatedAcres(null);
    }, []);

    const updateDrawing = useCallback(() => {
        const map = mapRef.current;
        if (!map) return;
        
        // Clear previous layers
        layersRef.current.markers.forEach(m => m.remove());
        layersRef.current.line?.remove();
        layersRef.current.polygon?.remove();
        layersRef.current.markers = [];
        
        if (points.length === 0) {
            setCalculatedAcres(null);
            return;
        };

        const latLngs = points.map(p => L.latLng(p.lat, p.lng));

        // Draw markers
        latLngs.forEach(latLng => {
            const marker = L.circleMarker(latLng, {
                radius: 6,
                color: '#ffffff',
                weight: 2,
                fillColor: '#16a34a',
                fillOpacity: 1
            }).addTo(map);
            layersRef.current.markers.push(marker);
        });

        // Draw line
        layersRef.current.line = L.polyline(latLngs, { color: '#16a34a', weight: 3, dashArray: '5, 5' }).addTo(map);

        // Draw polygon and calculate area if enough points
        if (points.length >= 3) {
            layersRef.current.polygon = L.polygon(latLngs, { color: '#16a34a' }).addTo(map);
            const areaInSqMeters = L.GeometryUtil.geodesicArea(latLngs);
            const areaInAcres = areaInSqMeters / 4046.86;
            setCalculatedAcres(areaInAcres);
        } else {
            setCalculatedAcres(null);
        }
    }, [points]);

    useEffect(() => {
        updateDrawing();
    }, [points, updateDrawing]);
    
    const mapContainerCallback = useCallback((node: HTMLDivElement | null) => {
        if (node === null) { // Unmounting: clean up
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
            }
            if (geoWatchIdRef.current !== null) {
                navigator.geolocation.clearWatch(geoWatchIdRef.current);
                geoWatchIdRef.current = null;
            }
            return;
        }

        if (node && mapRef.current === null) { // Mounting: initialize
            const map = L.map(node).setView(LAKKAVARAM_COORDS, 14);
            mapRef.current = map;
            
            L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
                attribution: 'Tiles &copy; Esri'
            }).addTo(map);

            map.on('click', (e: { latlng: LatLng }) => {
                setPoints(prev => [...prev, e.latlng]);
            });

            if (initialArea) {
                setPoints(initialArea);
            }
    
            let userLocationMarker: any = null;
            geoWatchIdRef.current = navigator.geolocation.watchPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    const userLatLng: [number, number] = [latitude, longitude];
                    if (userLocationMarker) {
                        userLocationMarker.setLatLng(userLatLng);
                    } else {
                        const userIcon = L.divIcon({
                            html: `<div class="w-4 h-4 rounded-full bg-blue-500 ring-4 ring-white/50 animate-pulse-blue"></div>`,
                            className: '',
                            iconSize: [16, 16],
                        });
                        userLocationMarker = L.marker(userLatLng, { icon: userIcon }).addTo(map);
                        if (!initialArea) {
                            map.setView(userLatLng, 16);
                        }
                    }
                },
                (error) => {
                    console.error("Geolocation error:", error);
                    if (!initialArea) map.setView(LAKKAVARAM_COORDS, 14);
                },
                { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
            );
    
            setTimeout(() => map.invalidateSize(), 100);
        }
    }, [isOpen, initialArea]);

    useEffect(() => {
        if (!isOpen) {
            clearDrawing();
        } else {
            if(initialArea) {
                setPoints(initialArea);
            } else {
                setPoints([]);
            }
            // Invalidate map size when modal opens
             if(mapRef.current) {
                setTimeout(() => mapRef.current!.invalidateSize(), 100);
            }
        }
    }, [isOpen, initialArea, clearDrawing]);
    
    const handleSave = () => {
        if (points && calculatedAcres !== null && points.length >= 3) {
            onSave(points, calculatedAcres);
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Draw Your Farm Area"
            wrapperClassName="z-[60]"
            footer={
                <div className="w-full flex justify-between items-center">
                    <div className="text-lg font-bold text-primary">
                        {calculatedAcres !== null ? (
                            <div className="flex items-center space-x-2 animate-fade-in">
                                <LeafIcon className="w-6 h-6" />
                                <span>{calculatedAcres.toFixed(2)} Acres</span>
                            </div>
                        ) : (
                            <div className="text-sm text-gray-500">Click on map to add points</div>
                        )}
                    </div>
                    <Button onClick={handleSave} disabled={points.length < 3}>
                        Confirm Area
                    </Button>
                </div>
            }
        >
            <div className="space-y-4">
                 <div className="p-2 bg-blue-50 border-l-4 border-blue-400 text-blue-800 text-sm flex justify-between items-center">
                    <p>Click on the map to add points and form a boundary. At least 3 points are needed.</p>
                     <Button variant="danger" size="sm" onClick={clearDrawing} leftIcon={<TrashIcon className="w-4 h-4"/>}>
                        Clear
                    </Button>
                </div>
                <div className="relative z-0">
                    <div ref={mapContainerCallback} style={{ height: '400px' }} className="rounded-lg cursor-crosshair"></div>
                </div>
            </div>
        </Modal>
    );
};