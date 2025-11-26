

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
// FIX: Add import for ReactDOMServer to resolve 'Cannot find name ReactDOMServer' error.
import ReactDOMServer from 'react-dom/server';
import { ClockIcon, BatteryIcon, RouteIcon, CheckIcon, EyeIcon, XIcon, CrosshairIcon, DroneIcon, LoaderIcon } from '../../components/icons';
import type { Map, LatLngTuple, LatLng, Marker, FeatureGroup, Polyline } from 'leaflet';
import { useLocalization } from '../../i18n/LanguageProvider';
import { BookingStatus, Booking } from '../../types';
import { useAppData } from '../../hooks/useAppData';
import { EnrouteTimeline } from './EnrouteTimeline';

// Declare Leaflet to satisfy TypeScript
declare const L: any;

// Simulation constants
const PREPARATION_DURATION_MS = 4000; // 4 seconds
const SIMULATION_DURATION_MS = 30000; // 30 seconds for a more realistic travel time
const DEMO_SPRAY_DURATION_MS = 60000; // 60 seconds for on-screen animation
const LAKKAVARAM_COORDS: LatLngTuple = [16.855, 81.53];
const PROVIDER_START_LATLNG: LatLngTuple = [16.95, 81.58]; // A bit north-east
const DEFAULT_FARM_LATLNG: LatLngTuple = LAKKAVARAM_COORDS;

interface LiveTrackingMapProps {
    booking: Booking;
}
type EnroutePhase = 'preparing' | 'traveling' | 'arrived';

const calculateBearing = (start: LatLng, end: LatLng): number => {
    if (start.equals(end)) return 0;
    const toRadians = (deg: number) => deg * Math.PI / 180;
    const toDegrees = (rad: number) => rad * 180 / Math.PI;

    const startLat = toRadians(start.lat);
    const startLng = toRadians(start.lng);
    const endLat = toRadians(end.lat);
    const endLng = toRadians(end.lng);

    const dLng = endLng - startLng;

    const y = Math.sin(dLng) * Math.cos(endLat);
    const x = Math.cos(startLat) * Math.sin(endLat) -
              Math.sin(startLat) * Math.cos(endLat) * Math.cos(dLng);
    
    const brng = toDegrees(Math.atan2(y, x));
    return (brng + 360) % 360;
};


const BatteryDisplay: React.FC<{ percentage: number, showLabel?: boolean, minimal?: boolean }> = ({ percentage, showLabel = true, minimal = false }) => {
    const clampedPercentage = Math.max(0, Math.min(100, percentage));
    const isLow = clampedPercentage <= 20;
    const barColor = isLow ? 'bg-red-500' : 'bg-green-500';
    const textColor = minimal ? 'text-white' : 'text-textPrimary';

    return (
        <div className="flex items-center space-x-1 sm:space-x-2">
            <div className="relative">
                <BatteryIcon className={`w-7 h-7 ${isLow ? 'text-red-500' : 'text-primary'} ${minimal ? 'text-white drop-shadow-md' : ''}`} />
                <div className="absolute top-[8px] left-[4px] w-[13px] h-[8px] bg-gray-200/50 rounded-sm overflow-hidden">
                    <div className={`${barColor} h-full`} style={{ width: `${clampedPercentage}%` }}></div>
                </div>
            </div>
            {showLabel && (
                <div>
                    {!minimal && <p className="text-xs text-gray-600 uppercase font-semibold">Battery</p>}
                    <p className={`text-md font-bold ${textColor} tabular-nums`}>{Math.round(clampedPercentage)}%</p>
                </div>
            )}
        </div>
    );
};

// Reusable noise overlay for "Live Feed" effect
const VideoNoiseOverlay = () => (
    <>
        {/* Vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_40%,rgba(0,0,0,0.6)_100%)] z-10 pointer-events-none"></div>
        {/* Scanlines */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%)] z-10 bg-[length:100%_4px] pointer-events-none opacity-50"></div>
        {/* Grain (Simulated) */}
        <div className="absolute inset-0 z-[5] opacity-[0.08] pointer-events-none" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`
        }}></div>
    </>
);

const SprayParticles: React.FC<{ type: 'fall' | 'drift' }> = ({ type }) => {
    // Generate random particles
    const particles = Array.from({ length: 20 }).map((_, i) => ({
        id: i,
        left: Math.random() * 100 + '%',
        delay: Math.random() * 1 + 's',
        duration: (0.5 + Math.random() * 0.5) + 's',
        opacity: 0.3 + Math.random() * 0.5
    }));

    const animClass = type === 'fall' ? 'animate-spray-fall' : 'animate-spray-drift';

    return (
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-30">
            {particles.map(p => (
                <div
                    key={p.id}
                    className={`absolute w-1 h-1 bg-white/60 rounded-full ${animClass}`}
                    style={{
                        left: p.left,
                        top: type === 'fall' ? '50%' : '60%', // Center for fall, lower for side view
                        animationDelay: p.delay,
                        animationDuration: p.duration,
                        opacity: p.opacity
                    }}
                />
            ))}
        </div>
    );
};

const FPVOverlay: React.FC<{
    onClose: () => void;
    battery: number;
    speed: number;
    isSpraying: boolean;
    bearing: number;
    mapRefCallback: (node: HTMLDivElement | null) => void;
}> = ({ onClose, battery, speed, isSpraying, bearing, mapRefCallback }) => {
    const { t } = useLocalization();
    const altitude = isSpraying ? 3.5 : 15; // Simulated altitude in meters
    
    return (
        <div className="absolute inset-0 z-[60] bg-black flex flex-col overflow-hidden animate-fade-in font-mono">
            {/* Real Top-Down Map Feed */}
            <div className="absolute inset-0 bg-black">
                <div 
                    ref={mapRefCallback} 
                    className="w-[150%] h-[150%] absolute -top-[25%] -left-[25%]"
                    style={{
                        transform: `rotate(${-bearing}deg)`,
                        transition: 'transform 0.1s linear'
                    }}
                ></div>
            </div>

            <VideoNoiseOverlay />
            
            {/* Realtime Spray Particles (Camera Facing Down, so spray falls away) */}
            {isSpraying && <SprayParticles type="fall" />}

            {/* HUD Layer */}
            <div className="relative z-20 flex flex-col h-full p-6 text-white text-shadow-md select-none">
                {/* Top Bar */}
                <div className="flex justify-between items-start">
                    <div className="flex flex-col space-y-1">
                        <div className="flex items-center space-x-2">
                            <div className="w-3 h-3 bg-red-600 rounded-full animate-pulse shadow-[0_0_8px_rgba(220,38,38,0.8)]"></div>
                            <span className="font-bold text-red-500 drop-shadow-md">REC</span>
                            <span className="bg-red-600/80 px-1.5 py-0.5 rounded text-xs text-white font-bold">LIVE</span>
                        </div>
                        <span className="text-xs opacity-90 text-white font-semibold">ISO 400 | 1/1200 | F2.8</span>
                        {isSpraying && (
                            <span className="text-sm font-bold bg-green-500/80 text-white px-2 py-0.5 rounded border border-green-400 animate-pulse mt-1 inline-block text-center shadow-lg">
                                {t('spraying')}
                            </span>
                        )}
                    </div>
                    
                    <div className="flex flex-col items-end space-y-2">
                        <button onClick={onClose} className="p-2 bg-black/40 hover:bg-black/60 rounded-full text-white transition-colors border border-white/20">
                            <XIcon className="w-6 h-6" />
                        </button>
                        <div className="flex items-center space-x-2 bg-black/60 px-3 py-1 rounded-lg backdrop-blur-md border border-white/10">
                            <BatteryDisplay percentage={battery} minimal={true} />
                        </div>
                        <div className="text-xs font-bold text-green-400">GPS: 16 SAT <span className="text-white ml-1">|||||</span></div>
                    </div>
                </div>

                {/* Center Reticle - Fixed to center of screen (Drone position) */}
                <div className="flex-1 flex items-center justify-center opacity-70">
                    <div className="relative w-64 h-64 flex items-center justify-center">
                        <CrosshairIcon className="w-12 h-12 text-white/90 drop-shadow-lg" />
                        <div className="absolute w-full h-[1px] bg-white/40 top-1/2 left-0"></div>
                        <div className="absolute w-[200px] h-[1px] bg-white/40 top-[40%] left-[28px]"></div>
                        <div className="absolute w-[200px] h-[1px] bg-white/40 top-[60%] left-[28px]"></div>
                    </div>
                </div>

                {/* Bottom Bar Telemetry */}
                <div className="flex justify-between items-end">
                    <div className="flex space-x-1 sm:space-x-8 bg-black/60 p-3 rounded-lg backdrop-blur-md border border-white/10 text-white">
                        <div className="flex flex-col items-center min-w-[60px]">
                            <span className="text-[10px] uppercase text-gray-300">H: {t('altitude')}</span>
                            <span className="text-xl font-bold">{altitude.toFixed(1)}<span className="text-xs ml-1 font-normal">m</span></span>
                        </div>
                        <div className="flex flex-col items-center min-w-[60px] border-l border-white/20 pl-4">
                            <span className="text-[10px] uppercase text-gray-300">V.S: {t('speed')}</span>
                            <span className="text-xl font-bold">{speed.toFixed(1)}<span className="text-xs ml-1 font-normal">m/s</span></span>
                        </div>
                        <div className="flex flex-col items-center min-w-[60px] border-l border-white/20 pl-4">
                            <span className="text-[10px] uppercase text-gray-300">{t('heading')}</span>
                            <span className="text-xl font-bold">{Math.round(bearing)}°</span>
                        </div>
                    </div>

                     {/* Coordinates */}
                    <div className="text-right text-xs font-semibold text-white space-y-1 bg-black/60 p-2 rounded backdrop-blur-sm">
                        <div className="text-green-400">LINK: 5.8GHz 100%</div>
                    </div>
                </div>
            </div>
        </div>
    );
};


export const LiveTrackingMap: React.FC<LiveTrackingMapProps> = ({ booking }) => {
    const { t } = useLocalization();
    const { animationState, updateAnimationState, role, provider } = useAppData();
    const { mapArea, status } = booking;
    
    const mapRef = useRef<Map | null>(null);
    const fpvMapRef = useRef<Map | null>(null); // Ref for the FPV overlay map

    const droneMarkerRef = useRef<Marker | null>(null);
    const farmerLocationMarkerRef = useRef<Marker | null>(null);
    const animationFrameId = useRef<number | null>(null);
    const featureGroupRef = useRef<FeatureGroup | null>(null);
    const animationStateRef = useRef({ lastUpdateTime: 0 });
    const farmerLocationWatchId = useRef<number | null>(null);
    const bearingRef = useRef<number>(0);
    const latestAnimationState = useRef(animationState);
    const userLocationRef = useRef<LatLng | null>(null);
    
    const currentDronePosRef = useRef<LatLng | null>(null);

    const [eta, setEta] = useState(0);
    const [distance, setDistance] = useState(0);
    const [progress, setProgress] = useState(0);
    const [battery, setBattery] = useState(100);
    const [isMapReady, setIsMapReady] = useState(false);
    const [isSpraying, setIsSpraying] = useState(false);
    const [userLocation, setUserLocation] = useState<LatLng | null>(null);
    const [enroutePhase, setEnroutePhase] = useState<EnroutePhase>('preparing');
    const [isSprayAnimationComplete, setIsSprayAnimationComplete] = useState(false);
    
    const [isFPVOpen, setIsFPVOpen] = useState(false);
    const [currentSpeed, setCurrentSpeed] = useState(0);
    const [currentBearing, setCurrentBearing] = useState(0);

    useEffect(() => {
        userLocationRef.current = userLocation;
    }, [userLocation]);

    const memoizedMapArea = useMemo(() => JSON.stringify(mapArea), [mapArea]);
    
    const isTrackingActive = [BookingStatus.EnRoute, BookingStatus.InProgress].includes(status);
    const isEnroute = status === BookingStatus.EnRoute;

    useEffect(() => {
        latestAnimationState.current = animationState;
    }, [animationState]);
    
    const mapContainerRef = useCallback((node: HTMLDivElement | null) => {
        if (node === null) {
            if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; featureGroupRef.current = null; }
            return;
        }

        if (node && mapRef.current === null) {
            const map = L.map(node, { zoomControl: true }).setView(DEFAULT_FARM_LATLNG, 13);
            mapRef.current = map;
            
            L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
                attribution: 'Tiles &copy; Esri'
            }).addTo(map);
            
            const labelsPane = map.createPane('labels');
            if (labelsPane) { labelsPane.style.zIndex = '650'; labelsPane.style.pointerEvents = 'none'; }

            L.tileLayer('https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png', {
                attribution: '&copy; CARTO', pane: 'labels'
            }).addTo(map);
    
            featureGroupRef.current = L.featureGroup().addTo(map);

            setTimeout(() => { if (node.clientWidth > 0) map.invalidateSize(); setIsMapReady(true); }, 150);
        }
    }, []);

    const fpvMapContainerRef = useCallback((node: HTMLDivElement | null) => {
        if (node === null) { if (fpvMapRef.current) { fpvMapRef.current.remove(); fpvMapRef.current = null; } return; }
        if (node && fpvMapRef.current === null && currentDronePosRef.current) {
             const map = L.map(node, { zoomControl: false, attributionControl: false, scrollWheelZoom: false, dragging: false, touchZoom: false, doubleClickZoom: false }).setView(currentDronePosRef.current, 20);
            fpvMapRef.current = map;
            L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { attribution: '' }).addTo(map);
            if (mapArea && mapArea.length >= 3) {
                 L.polygon(mapArea.map(p => [p.lat, p.lng]), { color: '#f59e0b', weight: 2, fillOpacity: 0.1, fillColor: '#f59e0b' }).addTo(map);
            }
        }
    }, [mapArea]);


    useEffect(() => {
        if (isTrackingActive && role === 'farmer') {
             farmerLocationWatchId.current = navigator.geolocation.watchPosition((position) => setUserLocation(L.latLng(position.coords.latitude, position.coords.longitude)), () => {}, { enableHighAccuracy: true });
        }
        return () => { if (farmerLocationWatchId.current) navigator.geolocation.clearWatch(farmerLocationWatchId.current); };
    }, [isTrackingActive, role]);

    useEffect(() => {
        if (!isMapReady || !featureGroupRef.current || role !== 'farmer') return;
        if (userLocation) {
            if (farmerLocationMarkerRef.current) farmerLocationMarkerRef.current.setLatLng(userLocation);
            else {
                 const tractorIconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15h2l1-3h5l2 3h2" /><path d="M19 15h-2l-2-3h-5l-1 3H3v-2l1-3h12l1 3v2z" /><path d="M12 5V2" /><path d="M10 5h4" /><circle cx="6.5" cy="18.5" r="2.5" /><circle cx="17.5" cy="18.5" r="2.5" /></svg>`;
                 const farmerIcon = L.divIcon({ html: `<div class="relative">${tractorIconSvg}</div>`, className: 'bg-green-100 text-primary-dark rounded-full shadow-lg p-1', iconSize: [32, 32], iconAnchor: [16, 16] });
                 farmerLocationMarkerRef.current = L.marker(userLocation, { icon: farmerIcon }).addTo(featureGroupRef.current).bindTooltip("Your Location", { permanent: false, direction: 'top' });
            }
        }
    }, [isMapReady, userLocation, role]);

    useEffect(() => {
        if (!isMapReady) return;

        const map = mapRef.current;
        const featureGroup = featureGroupRef.current;
        if (!map || !featureGroup) return;

        if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
        featureGroup.clearLayers();
        droneMarkerRef.current = null; farmerLocationMarkerRef.current = null;
        bearingRef.current = 0;
        setIsSprayAnimationComplete(false);
        setIsSpraying(false); setProgress(0); setBattery(100); setCurrentSpeed(0);
        
        let farmCenter: LatLng;

        if (mapArea && mapArea.length >= 3) {
            const farmLatLngs: LatLngTuple[] = mapArea.map(p => [p.lat, p.lng]);
            const farmPolygon = L.polygon(farmLatLngs, { color: '#f59e0b', weight: 2, fillOpacity: 0.2, fillColor: '#f59e0b' });
            featureGroup.addLayer(farmPolygon);
            farmCenter = farmPolygon.getBounds().getCenter();
        } else {
            farmCenter = L.latLng(DEFAULT_FARM_LATLNG);
        }

        const runSprayAnimation = () => {
            if (status !== BookingStatus.InProgress || !mapArea || mapArea.length < 3) return;
            setIsSpraying(true); setCurrentSpeed(5.5);
            const bounds = L.latLngBounds(mapArea.map(p => [p.lat, p.lng])); const ne = bounds.getNorthEast(); const sw = bounds.getSouthWest();
            const serpentineGridPath: LatLng[] = []; const heightInMeters = bounds.getNorthWest().distanceTo(bounds.getSouthWest()); const widthInMeters = bounds.getSouthWest().distanceTo(bounds.getSouthEast());
            const sprayWidthSpec = provider.droneSpecs['Spray Width'] || '7'; let sprayWidthInMeters = parseFloat(sprayWidthSpec.split('-')[0]); if (isNaN(sprayWidthInMeters) || sprayWidthInMeters <= 0) sprayWidthInMeters = 7;
            if (widthInMeters > heightInMeters) { const numLines = Math.max(2, Math.ceil(widthInMeters / sprayWidthInMeters)); const lngStep = (ne.lng - sw.lng) / (numLines - 1); for (let i = 0; i < numLines; i++) { const currentLng = sw.lng + lngStep * i; const intersections = []; for (let j = 0; j < mapArea.length; j++) { const p1 = mapArea[j]; const p2 = mapArea[(j + 1) % mapArea.length]; if ((p1.lng <= currentLng && p2.lng > currentLng) || (p2.lng <= currentLng && p1.lng > currentLng)) { const lngDiff = p2.lng - p1.lng; if (lngDiff !== 0) { const lat = p1.lat + (currentLng - p1.lng) * (p2.lat - p1.lat) / lngDiff; intersections.push(lat); } } } if (intersections.length >= 2) { intersections.sort((a, b) => a - b); const minLat = intersections[0]; const maxLat = intersections[intersections.length - 1]; if (i % 2 === 0) { serpentineGridPath.push(L.latLng(minLat, currentLng), L.latLng(maxLat, currentLng)); } else { serpentineGridPath.push(L.latLng(maxLat, currentLng), L.latLng(minLat, currentLng)); } } } } else { const numLines = Math.max(2, Math.ceil(heightInMeters / sprayWidthInMeters)); const latStep = (ne.lat - sw.lat) / (numLines - 1); for (let i = 0; i < numLines; i++) { const currentLat = sw.lat + latStep * i; const intersections = []; for (let j = 0; j < mapArea.length; j++) { const p1 = mapArea[j]; const p2 = mapArea[(j + 1) % mapArea.length]; if ((p1.lat <= currentLat && p2.lat > currentLat) || (p2.lat <= currentLat && p1.lat > currentLat)) { const latDiff = p2.lat - p1.lat; if (latDiff !== 0) { const lng = p1.lng + (currentLat - p1.lat) * (p2.lng - p1.lng) / latDiff; intersections.push(lng); } } } if (intersections.length >= 2) { intersections.sort((a, b) => a - b); const minLng = intersections[0]; const maxLng = intersections[intersections.length - 1]; if (i % 2 === 0) { serpentineGridPath.push(L.latLng(currentLat, minLng), L.latLng(currentLat, maxLng)); } else { serpentineGridPath.push(L.latLng(currentLat, maxLng), L.latLng(currentLat, minLng)); } } } }
            const gridPath: LatLng[] = [...serpentineGridPath]; if (gridPath.length === 0) return;
            const pathSegments = gridPath.map((p, i) => i > 0 ? { start: gridPath[i - 1], end: p, length: p.distanceTo(gridPath[i - 1]) } : null).filter(Boolean) as { start: LatLng, end: LatLng, length: number }[]; const totalDistance = pathSegments.reduce((sum, s) => sum + s.length, 0); if(totalDistance === 0) return;
            const REAL_SPRAY_DURATION_MS = booking.acres * 6 * 60 * 1000;
            L.polyline(gridPath, { color: 'rgba(255, 255, 255, 0.4)', weight: 3, dashArray: '4, 8' }).addTo(featureGroup);
            if (fpvMapRef.current) L.polyline(gridPath, { color: 'rgba(255, 255, 255, 0.4)', weight: 2, dashArray: '4, 8' }).addTo(fpvMapRef.current);
            const droneSprayingIcon = L.divIcon({ html: `<div class="drone-wrapper-for-rotation">${ReactDOMServer.renderToString(<DroneIcon className="w-6 h-6 text-primary"/>)}</div>`, className: 'bg-blue-100 rounded-full shadow-lg p-1 animate-pulse-blue', iconSize: [36, 36], iconAnchor: [18, 18] });
            if (!droneMarkerRef.current) { droneMarkerRef.current = L.marker(gridPath[0], { icon: droneSprayingIcon }).addTo(featureGroup); } else { droneMarkerRef.current.setIcon(droneSprayingIcon).setLatLng(gridPath[0]); }
            const sprayPathRef = L.polyline([], { color: '#a3e635', weight: 4, opacity: 0.7 }).addTo(featureGroup); let fpvSprayPathRef: Polyline | null = null; if (fpvMapRef.current) fpvSprayPathRef = L.polyline([], { color: '#a3e635', weight: 4, opacity: 0.7 }).addTo(fpvMapRef.current);
            const initialState = latestAnimationState.current[booking.id]; let initialElapsed = 0; if (initialState && initialState.status === status) { const timeSinceLastUpdate = Date.now() - initialState.lastUpdated; if (initialState.progress < 100) { initialElapsed = Math.min(((initialState.progress / 100) * DEMO_SPRAY_DURATION_MS) + timeSinceLastUpdate, DEMO_SPRAY_DURATION_MS); } else { initialElapsed = DEMO_SPRAY_DURATION_MS; } }
            const startTime = performance.now() - initialElapsed;
            const animateSpray = (currentTime: number) => {
                const elapsedTime = currentTime - startTime; const progressRatio = Math.min(elapsedTime / DEMO_SPRAY_DURATION_MS, 1);
                setProgress(progressRatio * 100); setBattery(90 - (progressRatio * 50)); setEta(Math.ceil((REAL_SPRAY_DURATION_MS - (progressRatio * REAL_SPRAY_DURATION_MS)) / 1000 / 60));
                const distanceCovered = totalDistance * progressRatio; let cumulativeDistance = 0, currentLatLng = gridPath[0], currentSegment: typeof pathSegments[0] | null = null; const pathPoints: LatLng[] = [gridPath[0]];
                for (const segment of pathSegments) { if (cumulativeDistance + segment.length >= distanceCovered) { const segmentProgress = (distanceCovered - cumulativeDistance) / segment.length; currentLatLng = L.latLng(segment.start.lat + (segment.end.lat - segment.start.lat) * segmentProgress, segment.start.lng + (segment.end.lng - segment.start.lng) * segmentProgress); pathPoints.push(currentLatLng); currentSegment = segment; break; } cumulativeDistance += segment.length; pathPoints.push(segment.end); }
                droneMarkerRef.current?.setLatLng(currentLatLng); map.setView(currentLatLng, 20, { animate: false });
                currentDronePosRef.current = currentLatLng; if (fpvMapRef.current) fpvMapRef.current.setView(currentLatLng, 20, { animate: false });
                if (currentSegment && currentSegment.length > 0.1) { bearingRef.current = calculateBearing(currentSegment.start, currentSegment.end); setCurrentBearing(bearingRef.current); }
                const iconEl = droneMarkerRef.current?.getElement(); if (iconEl) { const rotationWrapper = iconEl.querySelector('.drone-wrapper-for-rotation') as HTMLElement; if (rotationWrapper) { if (rotationWrapper.style.transition !== 'transform 0.3s ease-out') rotationWrapper.style.transition = 'transform 0.3s ease-out'; rotationWrapper.style.transform = `rotate(${bearingRef.current}deg)`; } }
                sprayPathRef.setLatLngs(pathPoints); if (fpvSprayPathRef) fpvSprayPathRef.setLatLngs(pathPoints);
                if (currentTime - animationStateRef.current.lastUpdateTime > 1000) updateAnimationState(booking.id, { progress: progressRatio * 100, lastUpdated: Date.now(), status: booking.status });
                if (progressRatio < 1) animationFrameId.current = requestAnimationFrame(animateSpray); else { setIsSprayAnimationComplete(true); setCurrentSpeed(0); updateAnimationState(booking.id, { progress: 100, lastUpdated: Date.now(), status: booking.status }); }
            }; animationFrameId.current = requestAnimationFrame(animateSpray);
        }
        
        if (isTrackingActive) {
            if (status === BookingStatus.EnRoute) {
                const providerLatLng = L.latLng(PROVIDER_START_LATLNG);
                const routePoints = [providerLatLng, L.latLng(providerLatLng.lat - 0.04, providerLatLng.lng - 0.05), L.latLng(farmCenter.lat + 0.02, farmCenter.lng - 0.015), farmCenter];
                const providerBaseIcon = L.divIcon({ html: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24" fill="none" stroke="#14532d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`, className: 'bg-green-100 rounded-full shadow p-1'});
                featureGroup.addLayer(L.marker(providerLatLng, { icon: providerBaseIcon }).bindTooltip("Provider's Base", { permanent: true, direction: 'top', offset: [0, -15] }));
                const droneEnrouteIcon = L.divIcon({ html: `<div class="drone-wrapper-for-rotation">${ReactDOMServer.renderToString(<DroneIcon className="w-6 h-6 text-primary"/>)}</div>`, className: 'bg-blue-100 rounded-full shadow-lg p-1 animate-pulse', iconSize: [36, 36], iconAnchor: [18, 18] });
                droneMarkerRef.current = L.marker(providerLatLng, { icon: droneEnrouteIcon }).addTo(featureGroup);
                featureGroup.addLayer(L.polyline(routePoints, { color: '#3b82f6', weight: 4, dashArray: '5, 10' }));
                const routeSegments = routePoints.map((p, i) => i > 0 ? { start: routePoints[i-1], end: p, distance: p.distanceTo(routePoints[i-1]) } : null).filter(Boolean) as {start: LatLng, end: LatLng, distance: number}[];
                const totalRouteDistance = routeSegments.reduce((sum, s) => sum + s.distance, 0);
                const initialState = latestAnimationState.current[booking.id]; let initialElapsed = 0; if (initialState && initialState.status === status) { const timeSinceLastUpdate = Date.now() - initialState.lastUpdated; const totalSimTime = PREPARATION_DURATION_MS + SIMULATION_DURATION_MS; const restoredProgressTime = (initialState.progress / 100) * totalSimTime; initialElapsed = Math.min(restoredProgressTime + timeSinceLastUpdate, totalSimTime); }
                const startTime = performance.now() - initialElapsed; const averageSpeedMetersPerMs = totalRouteDistance / SIMULATION_DURATION_MS; const speedMs = averageSpeedMetersPerMs * 1000;
                const animate = (currentTime: number) => {
                    const elapsedTime = currentTime - startTime;
                    if (elapsedTime < PREPARATION_DURATION_MS) { setEnroutePhase('preparing'); const prepProgress = (elapsedTime / PREPARATION_DURATION_MS) * 100; setProgress(prepProgress / 2); setEta(Math.ceil((SIMULATION_DURATION_MS) / 1000 / 60)); setCurrentSpeed(0); } 
                    else if (elapsedTime < PREPARATION_DURATION_MS + SIMULATION_DURATION_MS) { setEnroutePhase('traveling'); const travelElapsedTime = elapsedTime - PREPARATION_DURATION_MS; const progressRatio = Math.min(travelElapsedTime / SIMULATION_DURATION_MS, 1); setProgress(50 + (progressRatio * 50)); setCurrentSpeed(speedMs); const distanceTravelled = totalRouteDistance * progressRatio; let cumulativeDistance = 0, currentLatLng = providerLatLng, currentSegment: typeof routeSegments[0] | null = null; for (const segment of routeSegments) { if (cumulativeDistance + segment.distance >= distanceTravelled) { const segmentProgress = (distanceTravelled - cumulativeDistance) / segment.distance; currentLatLng = L.latLng(segment.start.lat + (segment.end.lat - segment.start.lat) * segmentProgress, segment.start.lng + (segment.end.lng - segment.start.lng) * segmentProgress); currentSegment = segment; break; } cumulativeDistance += segment.distance; }
                    droneMarkerRef.current?.setLatLng(currentLatLng); if (!map.getBounds().contains(currentLatLng)) map.setView(currentLatLng, map.getZoom(), { animate: false });
                    currentDronePosRef.current = currentLatLng; if (fpvMapRef.current) fpvMapRef.current.setView(currentLatLng, 20, { animate: false });
                    if (currentSegment && currentSegment.distance > 0.1) { bearingRef.current = calculateBearing(currentSegment.start, currentSegment.end); setCurrentBearing(bearingRef.current); }
                    const iconEl = droneMarkerRef.current?.getElement(); if (iconEl) { const rotationWrapper = iconEl.querySelector('.drone-wrapper-for-rotation') as HTMLElement; if (rotationWrapper) { rotationWrapper.style.transition = 'transform 0.2s linear'; rotationWrapper.style.transform = `rotate(${bearingRef.current}deg)`; } }
                    const targetLocation = userLocationRef.current || farmCenter; const distanceToTarget = currentLatLng.distanceTo(targetLocation); setDistance(distanceToTarget / 1000);
                    const etaMs = averageSpeedMetersPerMs > 0 ? distanceToTarget / averageSpeedMetersPerMs : 0; setEta(Math.ceil(etaMs / 1000 / 60)); setBattery(100 - (progressRatio * 10));
                    } else { setEnroutePhase('arrived'); setProgress(100); setEta(0); setDistance(0); setCurrentSpeed(0); droneMarkerRef.current?.setLatLng(farmCenter); map.setView(farmCenter, 17, { animate: false }); currentDronePosRef.current = farmCenter; }
                    const totalProgress = (elapsedTime / (PREPARATION_DURATION_MS + SIMULATION_DURATION_MS)) * 100; if (currentTime - animationStateRef.current.lastUpdateTime > 1000) updateAnimationState(booking.id, { progress: Math.min(totalProgress, 100), lastUpdated: Date.now(), status: booking.status });
                    if (totalProgress < 100) animationFrameId.current = requestAnimationFrame(animate); else { setEnroutePhase('arrived'); updateAnimationState(booking.id, { progress: 100, lastUpdated: Date.now(), status: booking.status }); }
                }; map.fitBounds(featureGroup.getBounds(), { padding: [50, 50]}); animationFrameId.current = requestAnimationFrame(animate);
            } else if (status === BookingStatus.InProgress) {
                runSprayAnimation();
            }
        } else {
            const bounds = featureGroup.getBounds();
            if (bounds.isValid()) map.fitBounds(bounds, { padding: [70, 70], maxZoom: 18 });
        }
        
        return () => {
            if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
        };
    }, [isMapReady, status, memoizedMapArea, role, t, updateAnimationState]);
    
    const renderInfoPanel = () => {
        if (isSpraying && isSprayAnimationComplete) {
            return (
                 <div className="mt-4 p-4 bg-surface rounded-lg border text-center">
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                        <CheckIcon className="w-10 h-10 text-green-600" />
                    </div>
                    <p className="font-bold text-xl text-textPrimary mt-3">{t('sprayingComplete')}</p>
                    <div className="flex items-center justify-center space-x-2 mt-2 text-gray-500 animate-pulse">
                       <ClockIcon className="w-5 h-5"/>
                       <span>{t('waitingForConfirmation')}</span>
                    </div>
                </div>
            )
        }
        if (isSpraying) {
             return (
                 <div className="mt-4 p-2 sm:p-4 bg-surface rounded-lg border">
                    <div className="flex justify-between items-baseline mb-1">
                        <p className="font-bold text-lg text-textPrimary">{t('sprayingInProgress')}</p>
                        <p className="font-semibold text-primary tabular-nums">{Math.round(progress)}% {t('Completed')}</p>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
                        <div className="bg-primary h-3 rounded-full" style={{ width: `${progress}%`, transition: 'width 300ms linear' }}/>
                    </div>
                     <div className="grid grid-cols-3 divide-x divide-gray-200 text-center border-t pt-2 sm:pt-4">
                        <div className="flex justify-center items-center px-1 sm:px-2"> <BatteryDisplay percentage={battery} /> </div>
                        <div className="flex justify-center items-center space-x-1 sm:space-x-2 px-1 sm:px-2"> <RouteIcon className="w-5 h-5 text-primary" /> <div> <p className="text-xs text-gray-600 uppercase font-semibold">Speed</p> <p className="text-md font-bold text-textPrimary">{currentSpeed.toFixed(1)} m/s</p> </div> </div>
                        <div className="flex justify-center items-center space-x-1 sm:space-x-2 px-1 sm:px-2"> <ClockIcon className="w-5 h-5 text-primary" /> <div> <p className="text-xs text-gray-600 uppercase font-semibold">Time Left</p> <p className="text-md font-bold text-textPrimary">{eta} {t('min')}</p> </div> </div>
                    </div>
                </div>
            )
        }
        if (isEnroute) { return (<div className="mt-4 p-4 bg-surface rounded-lg border"> <EnrouteTimeline phase={enroutePhase} eta={eta} /> </div> ) }
        return null;
    }

    return (
        <div className="relative">
             {isFPVOpen && ( <FPVOverlay onClose={() => setIsFPVOpen(false)} battery={battery} speed={currentSpeed} isSpraying={isSpraying} bearing={currentBearing} mapRefCallback={fpvMapContainerRef}/> )}
            <div className="flex justify-between items-center mb-2">
                <h4 className="text-md font-semibold text-textPrimary"> {isTrackingActive ? t('liveTracking') : t('selectedFarmArea')} </h4>
                {isTrackingActive && ( <div className="flex space-x-2"> <button onClick={() => setIsFPVOpen(true)} className="flex items-center space-x-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-full text-xs font-bold transition-colors animate-pulse-strong shadow-lg"> <EyeIcon className="w-4 h-4" /> <span>{t('liveCamera')}</span> </button> </div> )}
            </div>
            <div className="h-64 sm:h-80 rounded-lg overflow-hidden relative z-0 border border-slate-700 shadow-inner" ref={mapContainerRef}></div>
            <div className="transition-all duration-500"> {renderInfoPanel()} </div>
        </div>
    );
};