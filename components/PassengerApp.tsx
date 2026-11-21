
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  MapPin, Navigation, Clock, Search, ChevronRight, Users, Sparkles, Loader2, Target, 
  Info, BusFront, Globe, Compass, Map as MapIcon, Activity,
  Zap, Flag, X, Coffee, TrainFront, Locate, Gauge,
  Volume2, Eye, HandHelping, Accessibility, Bell, VolumeX, ShieldCheck, 
  CircleAlert, MoveRight, UserRoundPlus, HelpCircle, Flame, Heart, Languages, Settings,
  Check, SlidersHorizontal, Zap as SpeedIcon, Info as InfoIcon, FlameKindling, Waves,
  TrendingUp, AlertCircle, Timer, Calendar, UserCheck, Smartphone, MapPinned
} from 'lucide-react';
import { speakStatus } from '../services/geminiService';

declare const L: any;

interface PassengerAppProps {
  occupancy: number;
  totalSeats: number;
  onPriorityRequest?: (type: 'ASSISTANCE' | 'BOARDING' | 'WHEELCHAIR', stopName: string) => void;
}

interface Stop {
  name: { en: string; ta: string };
  distanceFromOrigin: string;
  lat: number;
  lng: number;
  pathIndex: number; 
  isAccessible: boolean;
}

type Language = 'en' | 'ta';
type Intensity = 'low' | 'medium' | 'high';
type Pattern = 'standard' | 'pulse' | 'heavy' | 'long' | 'double' | 'stop_reached' | 'target_reached';

interface VibrationConfig {
  intensity: Intensity;
  arrivalPattern: Pattern;
  requestPattern: Pattern;
}

const translations = {
  en: {
    destination: "DESTINATION",
    seats: "SEATS",
    eta: "ETA",
    speed: "SPEED",
    kmh: "km/h",
    searchPlaceholder: "Search for a bus stop...",
    noStopsFound: "No stops found matching",
    contrast: "Contrast",
    voice: "Voice",
    boarding: "Boarding",
    help: "Help",
    settings: "Settings",
    seatsFree: "SEATS FREE",
    currentCorridor: "Current Corridor",
    nextStop: "Next Stop",
    accServices: "Accessibility Services",
    accSub: "Optimized for Disabled & Elderly",
    wheelchair: "Request Wheelchair Ramp",
    wheelchairSub: "Notify Conductor to deploy ramp",
    deboardHelp: "Assistance for Deboarding",
    deboardSub: "Notify for exit assistance",
    lowFloor: "Low Floor Bus",
    lowFloorSub: "Active Status: Confirmed",
    sending: "Sending Request...",
    reqConfirmed: "Request Confirmed",
    reqSub: "The conductor has been notified of your requirement.",
    routeLandmarks: "Route Landmarks",
    statusIndicator: "Status Indicator",
    available: "AVAILABLE",
    ok: "OK",
    full: "FULL",
    language: "Language Selection",
    vibrationSettings: "Haptic Settings",
    intensity: "Vibration Intensity",
    arrivalPattern: "Arrival Alert Pattern",
    requestPattern: "Request Alert Pattern",
    low: "Low",
    medium: "Med",
    high: "High",
    standard: "Classic",
    pulse: "Pulse",
    heavy: "Strong",
    long: "Extended",
    double: "Double Tap",
    close: "Close",
    english: "English",
    tamil: "Tamil (தமிழ்)",
    occupied: "Full",
    arrivalSoon: "Arriving Soon",
    stopReached: "STOP REACHED",
    targetReached: "YOUR STOP HAS ARRIVED!",
    coordinates: "COORDINATES",
    traffic: "Traffic View",
    trafficInsights: "Traffic Intelligence",
    trafficDelay: "Congestion Detected",
    trafficClear: "Clear Route",
    smartAdvice: "Smart Travel Suggestions",
    delayMsg: "Expected delay due to heavy traffic. Consider the next express for 15% faster transit.",
    clearMsg: "Optimal speed maintained. Current flow is excellent.",
    proximityMsg: (name: string) => `You are almost at ${name}. Please prepare to deboard.`,
    confirmMsg: (type: string) => `Confirmation: Your priority ${type} request has been received by the conductor.`,
    arrivalMsg: (name: string, occ: number, vac: number) => `Arriving at ${name}. Bus occupancy is ${occ}. ${vac} seats available.`,
    targetArrivalMsg: (name: string) => `Attention! You have reached your destination: ${name}. Please deboard carefully.`
  },
  ta: {
    destination: "செல்லும் இடம்",
    seats: "இருக்கைகள்",
    eta: "நேரம்",
    speed: "வேகம்",
    kmh: "கி.மீ/ம",
    searchPlaceholder: "பேருந்து நிறுத்தத்தைத் தேடுங்கள்...",
    noStopsFound: "நிறுத்தம் எதுவும் இல்லை",
    contrast: "மாறுபாடு",
    voice: "குரல்",
    boarding: "ஏறுதல்",
    help: "உதவி",
    settings: "அமைப்புகள்",
    seatsFree: "இருக்கைகள் உள்ளன",
    currentCorridor: "தற்போதைய வழி",
    nextStop: "அடுத்த நிறுத்தம்",
    accServices: "மாற்றுத்திறனாளி சேவைகள்",
    accSub: "முதியவர்கள் மற்றும் மாற்றுத்திறனாளிகளுக்காக",
    wheelchair: "சக்கர நாற்காலி சாய்தளம்",
    wheelchairSub: "நடத்துனருக்கு தகவல் தெரிவிக்கவும்",
    deboardHelp: "இறங்குவதற்கு உதவி",
    deboardSub: "உதவி தேவை என்பதை தெரிவிக்கவும்",
    lowFloor: "தாழ்தள பேருந்து",
    lowFloorSub: "நிலை: உறுதி செய்யப்பட்டது",
    sending: "கோரிக்கை அனுப்பப்படுகிறது...",
    reqConfirmed: "கோரிக்கை உறுதி",
    reqSub: "நடத்துனருக்கு தகவல் தெரிவிக்கப்பட்டது.",
    routeLandmarks: "வழித்தட அடையாளங்கள்",
    statusIndicator: "இருக்கை நிலை",
    available: "கிடைப்பவை",
    ok: "சரி",
    full: "நிரம்பியது",
    language: "மொழித் தேர்வு",
    vibrationSettings: "அதிர்வு அமைப்புகள்",
    intensity: "அதிர்வு அளவு",
    arrivalPattern: "வருகை அறிவிப்பு",
    requestPattern: "கோரிக்கை அறிவிப்பு",
    low: "குறைவு",
    medium: "நடுத்தரம்",
    high: "அதிகம்",
    standard: "சாதாரண",
    pulse: "துடிப்பு",
    heavy: "வலிமையான",
    long: "நீண்ட",
    double: "இரட்டை",
    close: "மூடு",
    english: "ஆங்கிலம்",
    tamil: "தமிழ்",
    occupied: "நிறைவு",
    arrivalSoon: "விரைவில் வந்தடையும்",
    stopReached: "நிறுத்தம் வந்தடைந்தது",
    targetReached: "உங்கள் நிறுத்தம் வந்துவிட்டது!",
    coordinates: "ஆயத்தொலைவுகள்",
    traffic: "போக்குவரத்து",
    trafficInsights: "போக்குவரத்து நுண்ணறிவு",
    trafficDelay: "போக்குவரத்து நெரிசல்",
    trafficClear: "தெளிவான வழி",
    smartAdvice: "சிறந்த பயண ஆலோசனைகள்",
    delayMsg: "அதிக போக்குவரத்து நெரிசல் காரணமாக தாமதம் ஏற்படலாம். அடுத்த விரைவு பேருந்தை பரிசீலிக்கவும்.",
    clearMsg: "சிறந்த வேகம் பராமரிக்கப்படுகிறது. தற்போதைய போக்குவரத்து நிலை நன்றாக உள்ளது.",
    proximityMsg: (name: string) => `நீங்கள் ${name} நிறுத்தத்திற்கு மிக அருகில் உள்ளீர்கள். இறங்கத் தயார் நிலையில் இருங்கள்.`,
    confirmMsg: (type: string) => `உறுதிப்படுத்தல்: உங்கள் ${type} கோரிக்கை நடத்துனருக்கு கிடைத்துள்ளது.`,
    arrivalMsg: (name: string, occ: number, vac: number) => `${name} நிறுத்தத்திற்கு வருகிறது. பேருந்தில் ${occ} பயணிகள் உள்ளனர். ${vac} இருக்கைகள் காலியாக உள்ளன.`,
    targetArrivalMsg: (name: string) => `கவனம்! உங்கள் இலக்கை அடைந்துவிட்டீர்கள்: ${name}. கவனமாக இறங்கவும்.`
  }
};

const DETAILED_PATH: [number, number][] = [
  [11.0168, 76.9558], [11.0172, 76.9600], [11.0185, 76.9650], [11.0180, 76.9700], 
  [11.0160, 76.9750], [11.0130, 76.9820], [11.0118, 76.9858], [11.0125, 76.9890],
  [11.0145, 76.9930], [11.0180, 76.9980], [11.0250, 77.0020], [11.0280, 77.0080],
  [11.0310, 77.0110], [11.0340, 77.0120], [11.0360, 77.0150], [11.0380, 77.0180],
  [11.0420, 77.0250], [11.0450, 77.0320], [11.0480, 77.0400], [11.0520, 77.0500],
  [11.0550, 77.0580]
];

const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; 
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

export const PassengerApp: React.FC<PassengerAppProps> = ({ occupancy, totalSeats, onPriorityRequest }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const busMarkerRef = useRef<any>(null);
  const trafficLayerRef = useRef<any>(null);
  
  const [lang, setLang] = useState<Language>('en');
  const [showSettings, setShowSettings] = useState(false);
  const [vibrationConfig, setVibrationConfig] = useState<VibrationConfig>({
    intensity: 'medium',
    arrivalPattern: 'standard',
    requestPattern: 'standard'
  });

  const [selectedStopName, setSelectedStopName] = useState<string | null>(null);
  const [isFollowingBus, setIsFollowingBus] = useState(false);
  const [showTraffic, setShowTraffic] = useState(false);
  const [busCoord, setBusCoord] = useState({ lat: 11.0168, lng: 76.9558 });
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [etaMinutes, setEtaMinutes] = useState(12);
  const [trafficLevel, setTrafficLevel] = useState<number>(0.2); // 0 to 1
  const [highContrast, setHighContrast] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);
  const [isVisualAlertActive, setIsVisualAlertActive] = useState(false);
  const [activeRequest, setActiveRequest] = useState<string | null>(null);
  const [lastAnnouncedStop, setLastAnnouncedStop] = useState<string>("");
  const [isRequestSending, setIsRequestSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [showProximityAlert, setShowProximityAlert] = useState(false);
  const [showArrivalAlert, setShowArrivalAlert] = useState(false);

  const simPointIndexRef = useRef(0);
  const simProgressRef = useRef(0);
  const alertedStopRef = useRef<string | null>(null);

  const t = translations[lang];

  const stops: Stop[] = useMemo(() => [
    { name: { en: "Gandhipuram Central", ta: "காந்திபுரம் மத்திய நிலையம்" }, distanceFromOrigin: "0.0", lat: 11.0168, lng: 76.9558, pathIndex: 0, isAccessible: true },
    { name: { en: "Lakshmi Mills", ta: "லட்சுமி மில்ஸ்" }, distanceFromOrigin: "2.1", lat: 11.0118, lng: 76.9858, pathIndex: 6, isAccessible: true },
    { name: { en: "Peelamedu", ta: "பீளமேடு" }, distanceFromOrigin: "4.8", lat: 11.0250, lng: 77.0020, pathIndex: 10, isAccessible: true },
    { name: { en: "Hope College", ta: "ஹோப் காலேஜ்" }, distanceFromOrigin: "7.2", lat: 11.0420, lng: 77.0250, pathIndex: 16, isAccessible: true },
    { name: { en: "Tidel Park / IT SEZ", ta: "டைடல் பார்க்" }, distanceFromOrigin: "10.2", lat: 11.0550, lng: 77.0580, pathIndex: 20, isAccessible: true },
  ], []);

  const filteredStops = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return stops.filter(stop => 
      stop.name.en.toLowerCase().includes(searchQuery.toLowerCase()) ||
      stop.name.ta.includes(searchQuery)
    );
  }, [searchQuery, stops]);

  const vacantSeats = totalSeats - occupancy;
  const occupancyPercentage = (occupancy / totalSeats) * 100;
  const roundedOccupancy = Math.round(occupancyPercentage);

  useEffect(() => {
    if (highContrast) document.body.classList.add('high-contrast');
    else document.body.classList.remove('high-contrast');
  }, [highContrast]);

  const triggerVibration = (type: 'arrival' | 'request' | 'tap' | 'proximity' | 'stop_reached' | 'target_reached', forcePattern?: Pattern) => {
    if (!navigator.vibrate) return;
    if (type === 'tap') {
      navigator.vibrate(30);
      return;
    }
    const multiplier = vibrationConfig.intensity === 'low' ? 0.6 : vibrationConfig.intensity === 'high' ? 1.8 : 1;
    let sequence: number[] = [];
    
    const patternType = forcePattern || (type === 'arrival' ? vibrationConfig.arrivalPattern : vibrationConfig.requestPattern);

    if (type === 'target_reached') {
        sequence = [500, 100, 500, 100, 1000, 200, 1000]; // Very intense for final stop
    } else if (type === 'stop_reached') {
        sequence = [800, 200, 800, 200, 800];
    } else if (type === 'proximity') {
      sequence = [300, 100, 300, 100, 300];
    } else {
        switch (patternType) {
          case 'standard': sequence = [200, 100, 200]; break;
          case 'pulse': sequence = [100, 50, 100, 50, 100, 50, 100]; break;
          case 'heavy': sequence = [600, 100, 600]; break;
          case 'long': sequence = [1200, 300]; break;
          case 'double': sequence = [50, 30, 50, 500, 50, 30, 50]; break;
          default: sequence = [200, 100, 200];
        }
    }
    const finalSequence = sequence.map(d => Math.max(10, d * multiplier));
    navigator.vibrate(finalSequence);
  };

  useEffect(() => {
    if (mapContainerRef.current && !mapInstanceRef.current && typeof L !== 'undefined') {
      try {
        const map = L.map(mapContainerRef.current, { zoomControl: false, attributionControl: false })
          .setView([11.0250, 77.0020], 14);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
        L.polyline(DETAILED_PATH, { color: '#3b82f6', weight: 10, opacity: 0.8, className: 'route-glow', lineCap: 'round' }).addTo(map);
        
        stops.forEach(stop => {
          const stopIcon = L.divIcon({
            className: 'custom-stop-icon',
            html: `<div class="w-full h-full rounded-full bg-white shadow-xl flex items-center justify-center"><div class="w-2 h-2 rounded-full bg-blue-600"></div></div>`,
            iconSize: [20, 20]
          });
          L.marker([stop.lat, stop.lng], { icon: stopIcon }).addTo(map);
        });

        const busIcon = L.divIcon({
          className: 'custom-bus-icon',
          html: `<div class="bus-marker-body shadow-2xl scale-125 animate-pulse"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M19 17h2a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2M15 17h1a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-1m-4 0h-4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h4m4-10v10m-8-10v10m-4-6h16M7 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/></svg></div>`,
          iconSize: [44, 44]
        });
        busMarkerRef.current = L.marker(DETAILED_PATH[0], { icon: busIcon }).addTo(map);
        
        if (typeof L.heatLayer === 'function') {
          const trafficPoints = DETAILED_PATH.map((p, i) => {
            const intensity = (i % 8 === 0 || i % 7 === 0) ? 0.9 : 0.2;
            return [p[0], p[1], intensity];
          });
          trafficLayerRef.current = L.heatLayer(trafficPoints, {
            radius: 25,
            blur: 15,
            maxZoom: 17,
            gradient: { 0.4: 'blue', 0.6: 'lime', 0.8: 'yellow', 1: 'red' }
          });
        }
        mapInstanceRef.current = map;
      } catch (e) {
        console.error("Leaflet init failed:", e);
      }
    }
    
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [stops]);

  useEffect(() => {
    if (mapInstanceRef.current && trafficLayerRef.current) {
      if (showTraffic) trafficLayerRef.current.addTo(mapInstanceRef.current);
      else trafficLayerRef.current.remove();
    }
  }, [showTraffic]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!mapInstanceRef.current || !busMarkerRef.current) return;
      
      const pointIndex = simPointIndexRef.current;
      const progress = simProgressRef.current;

      if (pointIndex >= DETAILED_PATH.length - 1) { 
        simPointIndexRef.current = 0; 
        simProgressRef.current = 0; 
        alertedStopRef.current = null;
        return;
      }

      const start = DETAILED_PATH[pointIndex];
      const end = DETAILED_PATH[pointIndex + 1];
      const ratio = progress / 100;
      const lat = start[0] + (end[0] - start[0]) * ratio;
      const lng = start[1] + (end[1] - start[1]) * ratio;
      
      setBusCoord({ lat, lng });
      busMarkerRef.current.setLatLng([lat, lng]);
      if (isFollowingBus) mapInstanceRef.current.panTo([lat, lng]);

      const currentIntensity = (pointIndex % 8 === 0 || pointIndex % 7 === 0) ? 0.85 : 0.15;
      setTrafficLevel(currentIntensity);

      const dist = getDistance(start[0], start[1], end[0], end[1]);
      
      const trafficFactor = 1.0 - (currentIntensity * 0.7);
      const rawBaseSpeed = (dist / (7.5 / 3600)) * (0.9 + Math.random() * 0.2);
      const speedKmH = Math.max(30, Math.min(100, Math.round(rawBaseSpeed * trafficFactor)));
      setCurrentSpeed(speedKmH);

      const targetStopEn = selectedStopName || "Tidel Park / IT SEZ";
      const targetStop = stops.find(s => s.name.en === targetStopEn);
      if (targetStop) {
        const distToStop = getDistance(lat, lng, targetStop.lat, targetStop.lng);
        const calculatedEta = Math.max(1, Math.round((distToStop / speedKmH) * 60));
        setEtaMinutes(calculatedEta);

        if (selectedStopName && alertedStopRef.current !== selectedStopName) {
            if (calculatedEta <= 2 && calculatedEta > 0.5) {
              handleProximityAlert(targetStop.name[lang]);
              alertedStopRef.current = selectedStopName;
            }
        }
      }

      // Check if bus is at a stop
      const currentStop = stops.find(s => Math.abs(s.lat - lat) < 0.003 && Math.abs(s.lng - lng) < 0.003);
      if (currentStop && currentStop.name.en !== lastAnnouncedStop) {
        if (selectedStopName && currentStop.name.en === selectedStopName) {
           handleTargetArrival(currentStop.name[lang]);
        } else {
           handleStopArrival(currentStop.name[lang]);
        }
        setLastAnnouncedStop(currentStop.name.en);
      }

      const nextProgress = progress + 2;
      if (nextProgress > 100) {
        simProgressRef.current = 0;
        simPointIndexRef.current = pointIndex + 1;
      } else {
        simProgressRef.current = nextProgress;
      }
    }, 150);

    return () => clearInterval(interval);
  }, [isFollowingBus, stops, lastAnnouncedStop, lang, selectedStopName, occupancy, vacantSeats]);

  const handleProximityAlert = (stopName: string) => {
    const msg = t.proximityMsg(stopName);
    if (voiceActive) speakStatus(msg);
    setShowProximityAlert(true);
    triggerVibration('proximity');
    setTimeout(() => setShowProximityAlert(false), 8000);
  };

  const handleStopArrival = (stopName: string) => {
    const announcement = t.arrivalMsg(stopName, occupancy, vacantSeats);
    if (voiceActive) speakStatus(announcement);
    setIsVisualAlertActive(true);
    triggerVibration('stop_reached');
    setTimeout(() => setIsVisualAlertActive(false), 3000);
  };

  const handleTargetArrival = (stopName: string) => {
    const announcement = t.targetArrivalMsg(stopName);
    if (voiceActive) speakStatus(announcement);
    setShowArrivalAlert(true);
    triggerVibration('target_reached');
    // Keep target alert visible longer as it's critical
    setTimeout(() => setShowArrivalAlert(false), 10000);
  };

  const handlePriorityRequest = async (typeLabel: string) => {
    let reqType: 'ASSISTANCE' | 'BOARDING' | 'WHEELCHAIR' = 'ASSISTANCE';
    if (typeLabel.toLowerCase().includes('wheelchair') || typeLabel.includes('சக்கர நாற்காலி')) reqType = 'WHEELCHAIR';
    if (typeLabel.toLowerCase().includes('boarding') || typeLabel.includes('ஏறுதல்')) reqType = 'BOARDING';

    const currentStopName = lastAnnouncedStop || "Near Tidel Park";

    setActiveRequest(typeLabel);
    setIsRequestSending(true);
    setIsVisualAlertActive(true);
    triggerVibration('tap');
    
    if (onPriorityRequest) {
      onPriorityRequest(reqType, currentStopName);
    }

    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsRequestSending(false);
    
    const confirmationMsg = t.confirmMsg(typeLabel);
    if (voiceActive) speakStatus(confirmationMsg);
    triggerVibration('request');
    setTimeout(() => { 
      setIsVisualAlertActive(false); 
      setActiveRequest(null); 
    }, 6000);
  };

  const handleStopSelect = (stop: Stop) => {
    setSelectedStopName(stop.name.en);
    setSearchQuery("");
    setIsSearchFocused(false);
    triggerVibration('tap');
    if (mapInstanceRef.current) mapInstanceRef.current.flyTo([stop.lat, stop.lng], 16, { animate: true, duration: 1.5 });
  };

  const changeLanguage = (newLang: Language) => {
    setLang(newLang);
    triggerVibration('tap');
    if (voiceActive) speakStatus(newLang === 'en' ? "Language changed to English." : "மொழி தமிழுக்கு மாற்றப்பட்டது.");
  };

  const toggleVoice = () => {
    const nextVoiceState = !voiceActive;
    setVoiceActive(nextVoiceState);
    triggerVibration('tap');
    if (nextVoiceState) speakStatus(lang === 'en' ? "Voice guidance enabled." : "குரல் வழிகாட்டுதல் இயக்கப்பட்டது.");
    else window.speechSynthesis.cancel();
  };

  const getRequestIcon = (type: string) => {
    if (type.includes('Boarding') || type.includes('ஏறுதல்')) return <Locate size={32} />;
    if (type.includes('Wheelchair') || type.includes('சக்கர நாற்காலி')) return <Accessibility size={32} />;
    return <HandHelping size={32} />;
  };

  const updateVibrationPattern = (key: 'arrivalPattern' | 'requestPattern', val: Pattern) => {
    setVibrationConfig(prev => ({ ...prev, [key]: val }));
    triggerVibration(key === 'arrivalPattern' ? 'arrival' : 'request', val);
  };

  const updateVibrationIntensity = (val: Intensity) => {
    setVibrationConfig(prev => ({ ...prev, intensity: val }));
    triggerVibration('tap');
  };

  return (
    <div className={`flex flex-col gap-6 max-w-7xl mx-auto px-4 pb-12 transition-all ${highContrast ? 'accessible-icons' : ''}`}>
      {isVisualAlertActive && <div className="visual-alert-active" />}
      
      {activeRequest && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[10001] w-full max-w-md animate-in slide-in-from-bottom duration-500">
           <div className={`bg-slate-900 border-4 rounded-[2.5rem] shadow-2xl p-6 flex items-center gap-6 transition-all duration-300 ${isRequestSending ? 'border-blue-500/50' : 'border-emerald-500/50'}`}>
              <div className={`p-4 rounded-2xl shadow-lg transition-colors ${isRequestSending ? 'bg-blue-600' : 'bg-emerald-600'}`}>
                 {isRequestSending ? <Loader2 size={32} className="text-white animate-spin" /> : getRequestIcon(activeRequest)}
              </div>
              <div className="flex-1">
                 <h4 className="text-white font-black uppercase text-sm italic tracking-widest">
                    {isRequestSending ? t.sending : t.reqConfirmed}
                 </h4>
                 <p className="text-slate-400 text-xs font-bold mt-1 uppercase tracking-tight">
                    {activeRequest} - {t.reqSub}
                 </p>
                 {!isRequestSending && (
                   <div className="mt-2 w-full h-1 bg-emerald-950 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 animate-[progress_6s_linear]" />
                   </div>
                 )}
              </div>
              {!isRequestSending && (
                <button onClick={() => { setActiveRequest(null); triggerVibration('tap'); }} className="p-2 hover:bg-white/5 rounded-full text-slate-500">
                   <X size={24} />
                </button>
              )}
           </div>
        </div>
      )}

      {showProximityAlert && selectedStopName && (
        <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[10001] w-full max-w-md animate-in slide-in-from-top duration-500">
          <div className="bg-blue-600 border-4 border-blue-400 p-6 rounded-[2.5rem] shadow-2xl flex items-center gap-6">
            <div className="p-4 bg-white/20 rounded-2xl animate-pulse">
               <Bell size={32} className="text-white" />
            </div>
            <div className="flex-1">
               <h4 className="text-white font-black uppercase text-sm italic tracking-widest">{t.arrivalSoon}</h4>
               <p className="text-white/90 text-xs font-bold mt-1 leading-relaxed">
                  {t.proximityMsg(stops.find(s => s.name.en === selectedStopName)?.name[lang] || "")}
               </p>
            </div>
            <button onClick={() => setShowProximityAlert(false)} className="p-2 hover:bg-white/10 rounded-full text-white">
               <X size={24} />
            </button>
          </div>
        </div>
      )}

      {showArrivalAlert && selectedStopName && (
        <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[10002] w-full max-w-lg animate-in slide-in-from-top duration-700">
          <div className="bg-emerald-600 border-[6px] border-emerald-400 p-8 rounded-[3rem] shadow-[0_0_80px_rgba(16,185,129,0.5)] flex items-center gap-8 ring-8 ring-emerald-500/20">
            <div className="p-6 bg-white rounded-3xl animate-bounce shadow-2xl">
               <MapPinned size={48} className="text-emerald-600" />
            </div>
            <div className="flex-1">
               <h4 className="text-white font-black uppercase text-xl italic tracking-tighter leading-none mb-2">{t.targetReached}</h4>
               <p className="text-emerald-50 text-sm font-bold leading-relaxed uppercase tracking-tight">
                  {stops.find(s => s.name.en === selectedStopName)?.name[lang]} - {t.accSub}
               </p>
            </div>
            <button onClick={() => { setShowArrivalAlert(false); triggerVibration('tap'); }} className="p-4 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors">
               <X size={32} />
            </button>
          </div>
        </div>
      )}

      {showSettings && (
        <div className="fixed inset-0 z-[10000] bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-6 animate-fade-in overflow-y-auto">
          <div className="bg-slate-900 border-4 border-slate-800 rounded-[3rem] w-full max-w-2xl p-8 md:p-12 shadow-[0_0_100px_rgba(0,0,0,0.8)] my-8">
            <div className="flex items-center justify-between mb-10">
               <div className="flex items-center gap-5">
                  <div className="p-4 bg-blue-600 rounded-2xl shadow-lg"><Settings size={32} className="text-white" /></div>
                  <h2 className="text-3xl font-black text-white italic uppercase tracking-tighter">{t.settings}</h2>
               </div>
               <button onClick={() => { setShowSettings(false); triggerVibration('tap'); }} className="p-4 hover:bg-white/5 rounded-full text-slate-500"><X size={32} /></button>
            </div>
            
            <div className="space-y-12 max-h-[60vh] overflow-y-auto pr-4 scrollbar-hide">
               {/* Language Selection */}
               <div className="space-y-4">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-widest block italic flex items-center gap-2"><Languages size={14} /> {t.language}</label>
                  <div className="grid grid-cols-2 gap-4">
                     <button onClick={() => changeLanguage('en')} className={`py-6 rounded-2xl border-4 font-black uppercase text-sm tracking-widest transition-all ${lang === 'en' ? 'bg-blue-600 border-blue-400 text-white shadow-xl scale-105' : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-700'}`}>{t.english}</button>
                     <button onClick={() => changeLanguage('ta')} className={`py-6 rounded-2xl border-4 font-black uppercase text-sm tracking-widest transition-all ${lang === 'ta' ? 'bg-blue-600 border-blue-400 text-white shadow-xl scale-105' : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-700'}`}>{t.tamil}</button>
                  </div>
               </div>

               {/* Vibration Settings */}
               <div className="space-y-8 pt-8 border-t border-slate-800/50">
                  <div className="flex items-center gap-4 mb-2">
                    <Smartphone size={20} className="text-blue-500" />
                    <h3 className="text-lg font-black text-white uppercase italic tracking-widest">{t.vibrationSettings}</h3>
                  </div>

                  {/* Intensity Presets */}
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block italic">{t.intensity}</label>
                    <div className="grid grid-cols-3 gap-4">
                       {(['low', 'medium', 'high'] as Intensity[]).map(val => (
                          <button key={val} onClick={() => updateVibrationIntensity(val)} className={`py-6 rounded-2xl border-4 font-black uppercase text-xs tracking-widest transition-all ${vibrationConfig.intensity === val ? 'bg-blue-600 border-blue-400 text-white shadow-xl scale-105' : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-700'}`}>{t[val]}</button>
                       ))}
                    </div>
                  </div>

                  {/* Arrival Pattern Selection */}
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block italic">{t.arrivalPattern}</label>
                    <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
                       {(['standard', 'pulse', 'heavy', 'long', 'double'] as Pattern[]).map(val => (
                          <button key={val} onClick={() => updateVibrationPattern('arrivalPattern', val)} className={`py-4 rounded-xl border-2 font-black uppercase text-[9px] tracking-widest transition-all ${vibrationConfig.arrivalPattern === val ? 'bg-blue-600 border-blue-400 text-white shadow-lg' : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-700'}`}>{t[val] || val}</button>
                       ))}
                    </div>
                  </div>

                  {/* Request Pattern Selection */}
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block italic">{t.requestPattern}</label>
                    <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
                       {(['standard', 'pulse', 'heavy', 'long', 'double'] as Pattern[]).map(val => (
                          <button key={val} onClick={() => updateVibrationPattern('requestPattern', val)} className={`py-4 rounded-xl border-2 font-black uppercase text-[9px] tracking-widest transition-all ${vibrationConfig.requestPattern === val ? 'bg-blue-600 border-blue-400 text-white shadow-lg' : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-700'}`}>{t[val] || val}</button>
                       ))}
                    </div>
                  </div>
               </div>
            </div>
            
            <button onClick={() => setShowSettings(false)} className="w-full mt-12 py-6 bg-slate-800 hover:bg-slate-750 text-white rounded-3xl font-black uppercase tracking-widest transition-all border-4 border-slate-700">{t.close}</button>
          </div>
        </div>
      )}

      {/* Main App Content */}
      <div className="relative z-[2000]">
        <div className={`flex items-center gap-4 bg-slate-900 border-2 rounded-[2rem] px-6 py-4 shadow-xl transition-all ${isSearchFocused ? 'border-blue-500 ring-4 ring-blue-500/20' : 'border-slate-800'}`}>
          <Search className={isSearchFocused ? 'text-blue-500' : 'text-slate-500'} size={24} />
          <input type="text" placeholder={t.searchPlaceholder} className="bg-transparent border-none outline-none flex-1 text-white font-bold placeholder:text-slate-600 tracking-tight" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onFocus={() => setIsSearchFocused(true)} />
          {searchQuery && <button onClick={() => setSearchQuery("")} className="p-2 hover:bg-white/5 rounded-full"><X size={20} className="text-slate-500" /></button>}
        </div>
      </div>

      <div className="bg-black border-4 border-slate-800 p-2 rounded-xl shadow-2xl relative overflow-hidden">
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex items-center justify-between font-led">
           <div className="flex flex-col">
              <span className="text-amber-500 text-[10px] tracking-widest uppercase mb-1">{t.destination}</span>
              <span className="text-amber-400 text-3xl font-black italic">{lang === 'en' ? 'TIDEL PARK' : 'டைடல் பார்க்'}</span>
           </div>
           <div className="flex items-center gap-8">
              <div className="flex flex-col items-center">
                 <span className="text-amber-500 text-[10px] uppercase">{t.speed}</span>
                 <div className="flex items-baseline gap-1">
                    <span className="text-amber-400 text-3xl font-black">{currentSpeed}</span>
                    <span className="text-amber-500 text-[8px]">{t.kmh}</span>
                 </div>
              </div>
              <div className="h-12 w-px bg-slate-800" />
              <div className="flex flex-col items-center">
                 <span className="text-amber-500 text-[10px] uppercase">{t.seats}</span>
                 <div className="flex items-center gap-2">
                    <div className="flex items-baseline gap-1">
                      <span className={`text-4xl font-black ${occupancyPercentage > 90 ? 'text-red-500' : 'text-emerald-400'}`}>{vacantSeats}</span>
                    </div>
                 </div>
              </div>
              <div className="h-12 w-px bg-slate-800" />
              <div className="flex flex-col items-center">
                 <span className="text-amber-500 text-[10px] uppercase">{t.eta}</span>
                 <span className={`text-3xl font-black ${trafficLevel > 0.7 ? 'text-red-500' : 'text-amber-400'}`}>{etaMinutes}m</span>
              </div>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <button onClick={() => { setHighContrast(!highContrast); triggerVibration('tap'); }} className={`p-6 rounded-[2rem] flex flex-col items-center justify-center gap-3 font-black transition-all border-4 ${highContrast ? 'bg-white text-black border-black' : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'}`}><Eye size={40} /><span className="uppercase text-[10px] tracking-widest">{t.contrast}</span></button>
        <button onClick={toggleVoice} className={`p-6 rounded-[2rem] flex flex-col items-center justify-center gap-3 font-black transition-all border-4 ${voiceActive ? 'bg-blue-600 text-white border-blue-400' : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'}`}>{voiceActive ? <Volume2 size={40} /> : <VolumeX size={40} />}<span className="uppercase text-[10px] tracking-widest">{t.voice}</span></button>
        <button onClick={() => { setShowSettings(true); triggerVibration('tap'); }} className="p-6 rounded-[2rem] bg-slate-900 border-4 border-slate-800 text-slate-300 flex flex-col items-center justify-center gap-3 font-black hover:border-blue-500 transition-all"><Languages size={40} /><span className="uppercase text-[10px] tracking-widest">{lang === 'en' ? 'தமிழ்' : 'English'}</span></button>
        <button onClick={() => { setShowSettings(true); triggerVibration('tap'); }} className="p-6 rounded-[2rem] bg-slate-900 border-4 border-slate-800 text-slate-300 flex flex-col items-center justify-center gap-3 font-black hover:border-blue-500 transition-all"><Settings size={40} /><span className="uppercase text-[10px] tracking-widest">{t.settings}</span></button>
        <button onClick={() => handlePriorityRequest(lang === 'en' ? 'Boarding' : 'ஏறுதல்')} disabled={isRequestSending} className="p-6 rounded-[2rem] bg-emerald-600 border-4 border-emerald-400 text-white flex flex-col items-center justify-center gap-3 font-black transition-all hover:bg-emerald-500 active:scale-95 disabled:opacity-50">{isRequestSending && activeRequest?.includes(lang === 'en' ? 'Boarding' : 'ஏறுதல்') ? <Loader2 className="animate-spin" size={40} /> : <Locate size={40} />}<span className="uppercase text-[10px] tracking-widest">{t.boarding}</span></button>
        <button onClick={() => handlePriorityRequest(lang === 'en' ? 'Assistance' : 'உதவி')} disabled={isRequestSending} className="p-6 rounded-[2rem] bg-amber-600 border-4 border-amber-400 text-white flex flex-col items-center justify-center gap-3 font-black transition-all hover:bg-amber-500 active:scale-95 disabled:opacity-50">{isRequestSending && activeRequest?.includes(lang === 'en' ? 'Assistance' : 'உதவி') ? <Loader2 className="animate-spin" size={40} /> : <HandHelping size={40} />}<span className="uppercase text-[10px] tracking-widest">{t.help}</span></button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="bg-slate-900 border-4 border-slate-800 rounded-[3.5rem] overflow-hidden relative h-[500px] shadow-2xl">
            <div ref={mapContainerRef} className="map-host"></div>
            <div className="absolute top-6 left-6 z-[1000] flex flex-col gap-3">
               <div className="bg-slate-950/95 backdrop-blur-xl border-2 border-slate-800 p-4 rounded-2xl flex items-center gap-4 shadow-2xl">
                  <div className={`w-3 h-3 rounded-full ${occupancyPercentage > 90 ? 'bg-red-500' : 'bg-emerald-500'} animate-pulse`} />
                  <span className="text-sm font-black text-white italic tracking-tighter uppercase">{vacantSeats} {t.seatsFree}</span>
               </div>
            </div>
            <div className="absolute bottom-6 left-6 right-6 flex justify-between items-end pointer-events-none z-[1000]">
               <div className="flex gap-3 pointer-events-auto">
                 <button onClick={() => { setIsFollowingBus(!isFollowingBus); triggerVibration('tap'); }} className={`p-5 rounded-3xl shadow-xl border-4 backdrop-blur-xl transition-all ${isFollowingBus ? 'bg-blue-600 border-blue-400' : 'bg-slate-900/90 border-slate-800'}`}><Navigation size={32} className={isFollowingBus ? 'text-white' : 'text-blue-400'} /></button>
                 <button onClick={() => { setShowTraffic(!showTraffic); triggerVibration('tap'); }} className={`p-5 rounded-3xl shadow-xl border-4 backdrop-blur-xl transition-all ${showTraffic ? 'bg-orange-600 border-orange-400' : 'bg-slate-900/90 border-slate-800'}`}><Waves size={32} className={showTraffic ? 'text-white' : 'text-orange-400'} /></button>
               </div>
               <div className="bg-slate-950/90 backdrop-blur-xl border-4 border-slate-800 p-6 rounded-[2.5rem] flex items-center gap-8 shadow-2xl">
                  <div className="flex flex-col"><span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1 italic">{t.currentCorridor}</span><span className="text-xl font-black text-white uppercase italic tracking-tighter">{lang === 'en' ? 'Avinashi Road Express' : 'அவினாசி சாலை விரைவு'}</span></div>
                  <div className="h-10 w-px bg-slate-800" />
                  <div className="flex items-center gap-4"><Clock className={trafficLevel > 0.7 ? 'text-red-500' : 'text-blue-400'} size={28} /><div className="flex flex-col"><span className={`text-2xl font-black italic leading-none ${trafficLevel > 0.7 ? 'text-red-500' : 'text-white'}`}>{etaMinutes}m</span><span className="text-[9px] font-bold text-slate-500 uppercase mt-1">{t.nextStop}</span></div></div>
               </div>
            </div>
          </div>

          <div className="bg-slate-900 border-4 border-slate-800 rounded-[3rem] p-10 shadow-2xl">
            <div className="flex items-center gap-6 mb-10">
              <div className="p-4 bg-blue-600/10 rounded-2xl"><Accessibility size={40} className="text-blue-400" /></div>
              <div>
                <h3 className="text-2xl font-black text-white uppercase tracking-tighter italic">{t.accServices}</h3>
                <p className="text-xs text-slate-500 font-bold uppercase tracking-[0.4em]">{t.accSub}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <button 
                className="bg-slate-950 p-8 rounded-[2.5rem] border-4 border-blue-600 shadow-lg flex flex-col gap-4 hover:bg-blue-600/10 transition-all cursor-pointer group text-left outline-none focus:ring-4 focus:ring-blue-500" 
                onClick={() => handlePriorityRequest(lang === 'en' ? 'Wheelchair Ramp' : 'சக்கர நாற்காலி சாய்தளம்')}
                disabled={isRequestSending}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="p-5 bg-blue-600 rounded-2xl text-white group-hover:scale-110 transition-transform shadow-xl">
                     {isRequestSending && activeRequest?.includes('Wheelchair') ? <Loader2 className="animate-spin" size={32} /> : <Accessibility size={32} />}
                  </div>
                  <ChevronRight className="text-blue-500" />
                </div>
                <div>
                   <h4 className="text-xl font-black text-white uppercase italic leading-tight">{t.wheelchair}</h4>
                   <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">{t.wheelchairSub}</p>
                </div>
              </button>

              <button 
                className="bg-slate-950 p-8 rounded-[2.5rem] border-4 border-slate-800 shadow-lg flex flex-col gap-4 hover:border-amber-500/50 transition-all cursor-pointer group text-left outline-none focus:ring-4 focus:ring-amber-500" 
                onClick={() => handlePriorityRequest(lang === 'en' ? 'Deboarding Help' : 'இறங்குவதற்கு உதவி')}
                disabled={isRequestSending}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="p-5 bg-amber-600/20 rounded-2xl text-amber-500 group-hover:scale-110 transition-transform">
                     {isRequestSending && activeRequest?.includes('Deboard') ? <Loader2 className="animate-spin" size={32} /> : <UserCheck size={32} />}
                  </div>
                  <ChevronRight className="text-slate-700" />
                </div>
                <div>
                   <h4 className="text-xl font-black text-white uppercase italic leading-tight">{t.deboardHelp}</h4>
                   <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">{t.deboardSub}</p>
                </div>
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-slate-900 border-4 border-slate-800 rounded-[3rem] p-10 flex-1 shadow-2xl flex flex-col relative overflow-hidden">
            <div className="flex items-center justify-between mb-10"><div className="flex items-center gap-3"><Flag size={24} className="text-blue-500" /><span className="text-[10px] font-black text-slate-500 uppercase tracking-widest italic">{t.routeLandmarks}</span></div><div className="p-3 bg-blue-600/10 rounded-xl border-2 border-blue-500/20"><TrainFront size={28} className="text-blue-400" /></div></div>
            <div className="space-y-4 flex-1 overflow-auto scrollbar-hide pr-2">
               {stops.map((stop, i) => (
                 <div key={i} className={`relative flex gap-6 items-start pb-8 border-l-4 pl-6 transition-all ${stop.name.en === selectedStopName ? 'border-blue-600' : 'border-slate-800'}`}>
                   <div className={`absolute -left-[14px] top-0 w-6 h-6 rounded-full flex items-center justify-center z-10 transition-all ${stop.name.en === selectedStopName ? 'bg-blue-600 shadow-xl' : 'bg-slate-800'}`}><div className={`w-2 h-2 rounded-full ${stop.name.en === selectedStopName ? 'bg-white' : 'bg-slate-600'}`} /></div>
                   <div className="flex-1"><div className="flex items-center gap-3"><h4 className={`text-xl font-black italic tracking-tighter ${stop.name.en === selectedStopName ? 'text-white' : 'text-slate-400'}`}>{stop.name[lang]}</h4>{stop.isAccessible && <Heart size={14} className="text-pink-500 fill-pink-500" />}</div></div>
                   <button onClick={() => handleStopSelect(stop)} className={`p-3 rounded-2xl border-2 transition-all ${stop.name.en === selectedStopName ? 'bg-blue-600 border-blue-400 text-white shadow-xl' : 'border-slate-800 text-slate-700 hover:text-slate-400'}`}>{stop.name.en === selectedStopName ? <Bell size={24} className="animate-pulse" /> : <MoveRight size={24} />}</button>
                 </div>
               ))}
            </div>
          </div>
          <div className={`rounded-[3.5rem] p-12 shadow-2xl relative overflow-hidden transition-all duration-700 h-72 flex flex-col justify-center border-4 ${trafficLevel > 0.7 ? 'bg-red-600 border-red-400' : 'bg-blue-600 border-blue-400'}`}>
             <div className="absolute -right-16 -bottom-16 opacity-10"><Clock size={280} /></div>
             <p className="text-xs font-black text-white/60 uppercase tracking-[0.4em] italic mb-6">{t.stopReached} ALERT</p>
             <div className="flex items-baseline gap-6">
               <div className="flex items-baseline gap-2">
                 <span className="text-8xl font-black text-white italic tracking-tighter leading-none">{etaMinutes}</span>
                 <span className="text-xl font-bold text-white/40 italic">MIN</span>
               </div>
               <div className="flex flex-col"><span className="text-2xl font-black text-white/90 uppercase tracking-widest italic">{t.eta}</span><span className="text-xs font-bold text-white/50 uppercase tracking-[0.2em] mt-1">{trafficLevel > 0.7 ? 'Traffic Delay' : 'On Schedule'}</span></div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};
