
import React, { useEffect, useRef, useCallback } from 'react';
import type { Map, LatLngTuple } from 'leaflet';
import { BookingStatus } from '../../types';
import type { Booking } from '../../types';

interface BookingMapDisplayProps {
    mapArea: { lat: number; lng: number }[];
    status: BookingStatus;
}

// Declare Leaflet to satisfy TypeScript
declare const L: any;

export const BookingMapDisplay: React.FC<BookingMapDisplayProps> = ({ mapArea, status }) => {
    const mapRef = useRef<Map | null>(null);
    const polygonRef = useRef<any>(null);

    const mapContainerRef = useCallback((node: HTMLDivElement | null) => {
        if (node === null) { // Unmounting: clean up
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
            }
            return;
        }

        if (node && mapRef.current === null) { // Mounting: initialize
            const map = L.map(node, {
                zoomControl: false, scrollWheelZoom: false, dragging: false,
                touchZoom: false, doubleClickZoom: false,
            });
            L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
                attribution: 'Tiles &copy; Esri'
            }).addTo(map);
            mapRef.current = map;
        }
    }, []);

    // Effect for drawing/updating the polygon when mapArea changes.
    useEffect(() => {
        const map = mapRef.current;
        if (map && mapArea) {
            const timer = setTimeout(() => {
                if (polygonRef.current) {
                    polygonRef.current.remove();
                }
                const latLngs: LatLngTuple[] = mapArea.map(p => [p.lat, p.lng]);
                
                const isCompleted = status === BookingStatus.Completed;
                const polygonOptions = {
                    color: '#f59e0b', // amber-500
                    weight: 3,
                    fillColor: '#f59e0b',
                    fillOpacity: isCompleted ? 0.4 : 0.3,
                };

                const polygon = L.polygon(latLngs, polygonOptions).addTo(map);
                polygonRef.current = polygon;

                map.fitBounds(polygon.getBounds(), { padding: [20, 20] });
                map.invalidateSize();
            }, 150);

            return () => clearTimeout(timer);
        }
    }, [mapArea, status]);


    return (
        <div>
            <h4 className="text-md font-semibold text-textPrimary mb-2">Selected Farm Area</h4>
            <div ref={mapContainerRef} style={{ height: '200px' }} className="rounded-lg z-0"></div>
        </div>
    );
};
