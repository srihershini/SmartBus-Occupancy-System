
import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { LayoutDashboard, Monitor, Code2, BusFront, Activity, ShieldCheck, MapPin, Navigation, Bell, CheckCircle2, Accessibility, UserPlus, Clock, XCircle, HelpCircle } from 'lucide-react';
import { BusConfig, PassengerLog, ViewMode, PriorityRequest } from './types';
import { BusVisualizer } from './components/BusVisualizer';
import { Controls } from './components/Controls';
import { CodeViewer } from './components/CodeViewer';
import { AIReport } from './components/AIReport';
import { CameraSensor } from './components/CameraSensor';
import { PassengerApp } from './components/PassengerApp';
import { getSystemStatus } from './services/geminiService';

const BUS_CONFIG: BusConfig = {
  totalSeats: 40,
  rows: 10,
  cols: 4
};

const DETAILED_PATH: [number, number][] = [
  [11.0168, 76.9558], [11.0165, 76.9600], [11.0162, 76.9630], [11.0160, 76.9670],
  [11.0155, 76.9710], [11.0145, 76.9760], [11.0130, 76.9810], [11.0118, 76.9858],
  [11.0125, 76.9890], [11.0140, 76.9920], [11.0160, 76.9950], [11.0190, 76.9985],
  [11.0220, 77.0005], [11.0250, 77.0020], [11.0275, 77.0050], [11.0310, 77.0100],
  [11.0345, 77.0150], [11.0385, 77.0200], [11.0420, 77.0250], [11.0440, 77.0280],
  [11.0465, 77.0340], [11.0490, 77.0420], [11.0520, 77.0500], [11.0550, 77.0580]
];

const App: React.FC = () => {
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.DASHBOARD);
  const [occupancy, setOccupancy] = useState(0);
  const [manualEntryCount, setManualEntryCount] = useState(0);
  const [logs, setLogs] = useState<PassengerLog[]>([]);
  const [cameraActive, setCameraActive] = useState(false); // Changed to false to prevent auto-request on load
  const [systemCooling, setSystemCooling] = useState(false);
  const [priorityRequests, setPriorityRequests] = useState<PriorityRequest[]>([]);

  // Global Bus State for syncing ETA across views
  const [busCoord, setBusCoord] = useState({ lat: 11.0168, lng: 76.9558 });
  const [arrivalEta, setArrivalEta] = useState<number>(15);

  useEffect(() => {
    let pointIndex = 0;
    let progress = 0;
    const SEGMENT_STEPS = 120;
    const TOTAL_POINTS = DETAILED_PATH.length;
    
    const interval = setInterval(() => {
      if (pointIndex >= TOTAL_POINTS - 1) {
        pointIndex = 0;
        progress = 0;
      }
      
      const start = DETAILED_PATH[pointIndex];
      const end = DETAILED_PATH[pointIndex + 1];
      const ratio = progress / SEGMENT_STEPS;
      
      const lat = start[0] + (end[0] - start[0]) * ratio;
      const lng = start[1] + (end[1] - start[1]) * ratio;
      setBusCoord({ lat, lng });

      const currentProgress = (pointIndex + ratio) / (TOTAL_POINTS - 1);
      const remainingProgress = 1 - currentProgress;
      const MAX_ETA = 15;
      const calculatedEta = Math.ceil(remainingProgress * MAX_ETA);
      
      setArrivalEta(calculatedEta > 0 ? calculatedEta : 1);

      progress++;
      if (progress > SEGMENT_STEPS) {
        progress = 0;
        pointIndex++;
      }
    }, 100);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setSystemCooling(getSystemStatus().isCooling);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const registerMovement = useCallback((
    action: 'ENTRY' | 'EXIT', 
    source: 'AI' | 'MANUAL',
    confidence?: number,
    vector?: 'INBOUND' | 'OUTBOUND',
    count: number = 1
  ) => {
    setOccupancy(prev => {
      const isEntry = action === 'ENTRY';
      let nextCount = prev;

      if (isEntry) {
        nextCount = Math.min(BUS_CONFIG.totalSeats, prev + count);
      } else {
        nextCount = Math.max(0, prev - count);
      }
      
      if (nextCount === prev) return prev;
      
      if (source === 'MANUAL' && isEntry) {
        setManualEntryCount(m => m + count);
      }

      const newLog: PassengerLog = {
        id: Math.random().toString(36).substr(2, 9),
        timestamp: new Date(),
        action,
        currentOccupancy: nextCount,
        source,
        confidence,
        vector
      };
      setLogs(l => [newLog, ...l].slice(0, 50));
      return nextCount;
    });
  }, []);

  const handleManualEntry = useCallback(() => registerMovement('ENTRY', 'MANUAL'), [registerMovement]);
  const handleManualExit = useCallback(() => registerMovement('EXIT', 'MANUAL'), [registerMovement]);
  const handleAIEntry = useCallback((conf: number, vec: 'INBOUND', count: number) => 
    registerMovement('ENTRY', 'AI', conf, vec, count), [registerMovement]);
  const handleAIExit = useCallback((conf: number, vec: 'OUTBOUND', count: number) => 
    registerMovement('EXIT', 'AI', conf, vec, count), [registerMovement]);

  const handleSimulate = useCallback(() => {
    const actions: ('ENTRY' | 'EXIT')[] = ['ENTRY', 'ENTRY', 'EXIT'];
    actions.forEach((a, i) => {
      setTimeout(() => registerMovement(a, 'AI', 0.95, a === 'ENTRY' ? 'INBOUND' : 'OUTBOUND'), i * 600);
    });
  }, [registerMovement]);

  const handleReset = () => {
    setOccupancy(0);
    setManualEntryCount(0);
    setLogs([]);
    setPriorityRequests([]);
  };

  const addPriorityRequest = useCallback((type: 'ASSISTANCE' | 'BOARDING' | 'WHEELCHAIR', stopName: string) => {
    const newRequest: PriorityRequest = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      timestamp: new Date(),
      stopName,
      status: 'PENDING'
    };
    setPriorityRequests(prev => [newRequest, ...prev]);
    
    // Alert the user/conductor (vibrate the dashboard too)
    if (navigator.vibrate) navigator.vibrate([100, 50, 100, 50, 100]);
  }, []);

  const acknowledgeRequest = (id: string) => {
    setPriorityRequests(prev => prev.map(req => 
      req.id === id ? { ...req, status: 'ACKNOWLEDGED' } : req
    ));
    setTimeout(() => {
      setPriorityRequests(prev => prev.filter(req => req.id !== id));
    }, 2000);
  };

  const vacantSeats = BUS_CONFIG.totalSeats - occupancy;
  const occupancyRate = (occupancy / BUS_CONFIG.totalSeats) * 100;
  const statusColor = occupancyRate > 90 ? 'bg-red-500' : occupancyRate > 60 ? 'bg-yellow-500' : 'bg-emerald-500';

  const pendingRequests = priorityRequests.filter(r => r.status === 'PENDING');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2 rounded-lg shadow-lg">
                <BusFront className="text-white" size={24} />
              </div>
              <div>
                <h1 className="text-lg font-black text-white leading-none tracking-tighter uppercase italic">SmartBus</h1>
                <span className="text-[9px] text-slate-500 font-bold tracking-widest uppercase">Intelligent Mobility OS</span>
              </div>
            </div>

            <div className="flex space-x-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
              <NavButton active={viewMode === ViewMode.DASHBOARD} onClick={() => setViewMode(ViewMode.DASHBOARD)} icon={<LayoutDashboard size={14} />} label="Dispatch" />
              <NavButton active={viewMode === ViewMode.PASSENGER_APP} onClick={() => setViewMode(ViewMode.PASSENGER_APP)} icon={<Navigation size={14} />} label="Passenger" />
              <NavButton active={viewMode === ViewMode.EXTERNAL_DISPLAY} onClick={() => setViewMode(ViewMode.EXTERNAL_DISPLAY)} icon={<Monitor size={14} />} label="Station" />
              <NavButton active={viewMode === ViewMode.HARDWARE_CODE} onClick={() => setViewMode(ViewMode.HARDWARE_CODE)} icon={<Code2 size={14} />} label="API" />
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {viewMode === ViewMode.DASHBOARD && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in">
            <div className="lg:col-span-4 space-y-6">
              {/* Conductor Alert Center */}
              <div className={`bg-slate-900 border-4 rounded-3xl p-6 shadow-2xl relative overflow-hidden transition-colors duration-500 ${pendingRequests.some(r => r.type === 'WHEELCHAIR') ? 'border-blue-600 animate-pulse-slow' : 'border-slate-800'}`}>
                <div className="absolute -right-8 -top-8 opacity-5">
                   <Bell size={120} />
                </div>
                <div className="flex items-center justify-between mb-6">
                   <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${pendingRequests.length > 0 ? 'bg-red-600 animate-pulse' : 'bg-slate-800'}`}>
                         <Bell size={18} className="text-white" />
                      </div>
                      <h3 className="text-xs font-black text-white uppercase tracking-widest italic">Conductor Alerts</h3>
                   </div>
                   {pendingRequests.length > 0 && (
                     <span className="bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                       {pendingRequests.length} NEW
                     </span>
                   )}
                </div>

                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 scrollbar-hide">
                   {priorityRequests.length === 0 ? (
                     <div className="text-center py-6 border-2 border-dashed border-slate-800 rounded-2xl">
                        <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">No Active Requests</p>
                     </div>
                   ) : (
                     priorityRequests.map((req) => (
                       <div key={req.id} className={`p-4 rounded-2xl border-2 flex items-center gap-4 transition-all ${
                         req.status === 'ACKNOWLEDGED' 
                         ? 'bg-emerald-600/10 border-emerald-500/50 opacity-60' 
                         : req.type === 'WHEELCHAIR' ? 'bg-blue-600/20 border-blue-500 shadow-lg animate-in slide-in-from-right-4' : 'bg-slate-950 border-slate-800 animate-in fade-in slide-in-from-right-4'
                       }`}>
                          <div className={`p-3 rounded-xl ${
                            req.type === 'WHEELCHAIR' ? 'bg-blue-600 shadow-blue-500/50 shadow-lg' : 
                            req.type === 'ASSISTANCE' ? 'bg-amber-600' : 'bg-emerald-600'
                          }`}>
                             {req.type === 'WHEELCHAIR' ? <Accessibility size={20} className="text-white" /> : 
                              req.type === 'ASSISTANCE' ? <HelpCircle size={20} className="text-white" /> : <UserPlus size={20} className="text-white" />}
                          </div>
                          <div className="flex-1">
                             <h4 className="text-[11px] font-black text-white uppercase italic tracking-tight">{req.type === 'WHEELCHAIR' ? 'WHEELCHAIR RAMP' : req.type} REQUEST</h4>
                             <p className="text-[9px] font-bold text-slate-400 uppercase flex items-center gap-1 mt-0.5">
                               <MapPin size={8} /> {req.stopName}
                             </p>
                          </div>
                          {req.status === 'PENDING' ? (
                            <button 
                              onClick={() => acknowledgeRequest(req.id)}
                              className="p-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-white shadow-lg transition-transform active:scale-90"
                            >
                               <CheckCircle2 size={18} />
                            </button>
                          ) : (
                            <div className="text-emerald-500">
                               <CheckCircle2 size={18} />
                            </div>
                          )}
                       </div>
                     ))
                   )}
                </div>
              </div>

              <CameraSensor isActive={cameraActive} onEntry={handleAIEntry} onExit={handleAIExit} />
              <div className="grid grid-cols-3 gap-3">
                <StatCard label="Available" value={vacantSeats} color="text-emerald-400" />
                <StatCard label="Onboard" value={occupancy} color={occupancyRate > 80 ? 'text-red-400' : 'text-blue-400'} />
                <StatCard label="Manual En." value={manualEntryCount} color="text-amber-400" />
              </div>
              <Controls onEnter={handleManualEntry} onExit={handleManualExit} onReset={handleReset} onSimulate={handleSimulate} occupancy={occupancy} totalSeats={BUS_CONFIG.totalSeats} disabled={false} cameraActive={cameraActive} setCameraActive={setCameraActive} />
            </div>
            <div className="lg:col-span-8">
              <BusVisualizer occupancy={occupancy} config={BUS_CONFIG} />
            </div>
          </div>
        )}

        {viewMode === ViewMode.PASSENGER_APP && (
          <PassengerApp occupancy={occupancy} totalSeats={BUS_CONFIG.totalSeats} onPriorityRequest={addPriorityRequest} />
        )}

        {viewMode === ViewMode.EXTERNAL_DISPLAY && (
          <div className="flex items-center justify-center h-[calc(100vh-12rem)] animate-fade-in">
            <div className="bg-slate-900 w-full max-w-5xl p-12 rounded-[3.5rem] shadow-2xl border-[16px] border-slate-800 relative overflow-hidden">
              <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-12 text-center md:text-left">
                <div className="flex-1">
                   <h2 className="text-blue-500 text-[10px] uppercase tracking-[0.8em] mb-8 font-black italic">Station: Central Terminal</h2>
                   <div className="flex items-center gap-4 mb-12 bg-slate-950 p-5 rounded-3xl border border-slate-800/50 max-w-fit">
                      <div className={`w-4 h-4 rounded-full ${statusColor} animate-pulse`} />
                      <span className="text-2xl font-black text-white tracking-widest uppercase italic">
                        {occupancyRate > 95 ? 'NO VACANCY' : 'SEATS AVAILABLE'}
                      </span>
                   </div>
                   <div className="flex gap-12">
                      <div>
                        <p className="text-slate-500 text-[11px] font-black uppercase tracking-[0.4em] mb-3">Onboard</p>
                        <p className="text-7xl font-mono font-black text-white">{occupancy}</p>
                      </div>
                      <div className="w-px bg-slate-800 h-20 self-center"></div>
                      <div>
                        <p className="text-emerald-500 text-[11px] font-black uppercase tracking-[0.4em] mb-3">Vacant</p>
                        <p className="text-7xl font-mono font-black text-emerald-400">{vacantSeats}</p>
                      </div>
                   </div>
                </div>
                <div className="bg-slate-950 p-16 rounded-[5rem] border-4 border-slate-800/80 min-w-[380px] relative">
                   <p className="text-blue-500/80 uppercase tracking-[0.5em] text-[12px] font-black mb-8 italic text-center">Next Arrival</p>
                   <p className="text-[14rem] font-black text-blue-400 font-mono tracking-tighter leading-none text-center">
                     {String(arrivalEta).padStart(2, '0')}
                   </p>
                   <p className="text-[12px] font-bold text-slate-500 text-center uppercase tracking-widest mt-4">Minutes</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {viewMode === ViewMode.HARDWARE_CODE && (
          <div className="h-[calc(100vh-12rem)] space-y-6 animate-fade-in">
             <CodeViewer />
          </div>
        )}
      </main>
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
  <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-lg text-center">
    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">{label}</p>
    <p className={`text-2xl font-mono font-black tracking-tighter ${color}`}>{value}</p>
  </div>
);

const NavButton: React.FC<{ active: boolean; onClick: () => void; icon: React.ReactNode; label: string }> = ({ active, onClick, icon, label }) => (
  <button onClick={onClick} className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 border ${
      active ? 'bg-blue-600 border-blue-400 text-white shadow-2xl' : 'text-slate-500 border-transparent hover:text-slate-200 hover:bg-slate-900'
    }`}>
    {icon}
    <span className="hidden sm:inline">{label}</span>
  </button>
);

export default App;
