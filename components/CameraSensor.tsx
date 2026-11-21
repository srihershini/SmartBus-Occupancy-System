
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { CameraOff, Loader2, UserPlus, UserMinus, ShieldCheck, Target, Activity, Eye, ArrowRight, ArrowLeft, Users, Focus, Crosshair, MoveHorizontal, Lock, Zap, AlertTriangle, Timer, RefreshCw, Key, ShieldAlert, HelpCircle, Info, Settings, FlipHorizontal, Video, Scan } from 'lucide-react';
import { detectPassengerMovementSequence, getSystemStatus, DetectionResult } from '../services/geminiService';

interface CameraSensorProps {
  onEntry: (confidence: number, vector: 'INBOUND', count: number) => void;
  onExit: (confidence: number, vector: 'OUTBOUND', count: number) => void;
  isActive: boolean;
}

const BUFFER_SIZE = 15; 
const CAPTURE_INTERVAL = 250; // High speed capture (4 FPS)
const ANALYSIS_INTERVAL = 3000; // Aggressive analysis (every 3 seconds)

export type CameraFacingMode = 'user' | 'environment';

export const CameraSensor: React.FC<CameraSensorProps> = ({ onEntry, onExit, isActive }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [frameBuffer, setFrameBuffer] = useState<string[]>([]);
  const [lastAction, setLastAction] = useState<{ type: string, confidence: number, time: number, peopleCount: number } | null>(null);
  const [isCooling, setIsCooling] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [isPresenceDetected, setIsPresenceDetected] = useState(false);
  const [lastModelDecision, setLastModelDecision] = useState<string>("READY");
  const [nextScanIn, setNextScanIn] = useState(ANALYSIS_INTERVAL / 1000);
  const [facingMode, setFacingMode] = useState<CameraFacingMode>('environment'); 
  const [hasUserInteracted, setHasUserInteracted] = useState(false);

  const isSecureContext = window.isSecureContext;

  const stopCamera = useCallback(() => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  }, []);

  const requestCamera = useCallback(async () => {
    setPermissionError(null);
    setHasUserInteracted(true);
    
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const error = !isSecureContext 
        ? 'Camera API requires HTTPS or localhost.' 
        : 'Camera API not supported.';
      setPermissionError(error);
      return;
    }

    stopCamera();

    try {
      const constraints: MediaStreamConstraints = { 
        video: { 
          facingMode: { ideal: facingMode },
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 15 }
        } 
      };
      
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch(e => {
            console.error("Autoplay failed:", e);
          });
        };
      }
    } catch (err: any) {
      console.error("Camera access error:", err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setPermissionError('Camera blocked. Please check site settings.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        if (facingMode === 'environment') {
          setFacingMode('user');
        } else {
          setPermissionError('No camera found.');
        }
      } else {
        setPermissionError(`Camera Error: ${err.message || 'Check hardware connection'}`);
      }
    }
  }, [facingMode, stopCamera, isSecureContext]);

  const toggleCamera = () => {
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
    setFrameBuffer([]);
  };

  const performAnalysis = async () => {
    const status = getSystemStatus();
    if (status.isCooling) {
      setIsCooling(true);
      setLastModelDecision("COOLING DOWN");
      return;
    }

    if (isProcessing || frameBuffer.length < 3) return;

    setIsProcessing(true);
    setLastModelDecision("SENSING...");
    setNextScanIn(ANALYSIS_INTERVAL / 1000);
    
    try {
      const framesToAnalyze = [...frameBuffer];
      const result: DetectionResult = await detectPassengerMovementSequence(framesToAnalyze);
      
      if (result && result.action !== 'NONE' && result.peopleCount > 0) {
        setIsPresenceDetected(true);
        setLastModelDecision(`${result.action} DETECTED`);
        
        setLastAction({ 
          type: result.action, 
          confidence: result.confidence, 
          time: Date.now(),
          peopleCount: result.peopleCount 
        });

        if (result.action === 'ENTRY') {
          onEntry(result.confidence, 'INBOUND', result.peopleCount);
        } else if (result.action === 'EXIT') {
          onExit(result.confidence, 'OUTBOUND', result.peopleCount);
        }
        
        // Clear buffer immediately to avoid re-triggering for the same event
        setFrameBuffer([]); 
        setTimeout(() => setIsPresenceDetected(false), 3000);
      } else {
        setLastModelDecision("NO MOVEMENT");
        setTimeout(() => setLastModelDecision("READY"), 1000);
      }
    } catch (e: any) {
      setLastModelDecision("AI ERROR");
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    if (isActive && hasUserInteracted) {
      requestCamera();
    } else if (!isActive) {
      stopCamera();
      setFrameBuffer([]);
    }
    
    return () => stopCamera();
  }, [isActive, facingMode, requestCamera, stopCamera, hasUserInteracted]);

  useEffect(() => {
    if (!isActive || !!permissionError || !hasUserInteracted || !videoRef.current?.srcObject) return;

    const countdown = setInterval(() => {
      setNextScanIn(prev => (prev <= 0.1 ? ANALYSIS_INTERVAL / 1000 : prev - 0.1));
    }, 100);

    const captureTimer = setInterval(() => {
      if (!videoRef.current || !canvasRef.current || isProcessing) return;
      
      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (video.videoWidth === 0) return;
      
      canvas.width = 320; 
      canvas.height = 240;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      ctx.drawImage(video, 0, 0, 320, 240);
      const base64 = canvas.toDataURL('image/jpeg', 0.6).split(',')[1];
      
      setFrameBuffer(prev => {
        const next = [...prev, base64];
        return next.length > BUFFER_SIZE ? next.slice(1) : next;
      });
    }, CAPTURE_INTERVAL);

    const analysisTimer = setInterval(() => {
      performAnalysis();
    }, ANALYSIS_INTERVAL);

    return () => {
      clearInterval(captureTimer);
      clearInterval(analysisTimer);
      clearInterval(countdown);
    };
  }, [isActive, frameBuffer.length, isProcessing, permissionError, hasUserInteracted]);

  if (!isActive) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl h-64 flex flex-col items-center justify-center text-slate-500 overflow-hidden relative group">
        <CameraOff size={44} className="mb-4 opacity-10 group-hover:scale-110 transition-transform" />
        <span className="text-[10px] font-black uppercase tracking-[0.4em] opacity-30">Vision Sensor Offline</span>
      </div>
    );
  }

  if (!hasUserInteracted && !permissionError) {
    return (
      <div className="bg-slate-950 border-2 border-blue-900/50 rounded-2xl h-64 flex flex-col items-center justify-center text-center p-6 relative overflow-hidden animate-fade-in shadow-2xl">
        <div className="p-4 bg-blue-500/10 rounded-full mb-4">
          <Activity size={32} className="text-blue-500 animate-pulse" />
        </div>
        <h3 className="text-white font-black uppercase tracking-widest text-[10px] mb-4">Passenger Counting AI</h3>
        <button 
          onClick={requestCamera}
          className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-xl active:scale-95"
        >
          <Video size={16} /> Activate Sensor
        </button>
      </div>
    );
  }

  if (permissionError) {
    return (
      <div className="bg-slate-950 border-2 border-red-900/50 rounded-2xl min-h-[300px] flex flex-col items-center justify-center text-center p-8 relative overflow-hidden animate-fade-in shadow-2xl">
        <div className="absolute top-0 left-0 w-full h-1 bg-red-600 animate-pulse"></div>
        <div className="p-4 bg-red-500/10 rounded-full mb-4 ring-8 ring-red-500/5">
          <ShieldAlert size={32} className="text-red-500" />
        </div>
        <h3 className="text-white font-black uppercase tracking-widest text-[10px] mb-4">Hardware Access Error</h3>
        <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800 mb-6 max-w-sm text-center">
           <p className="text-slate-300 text-[11px] leading-relaxed font-bold">{permissionError}</p>
        </div>
        <button onClick={requestCamera} className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-2xl active:scale-95">
          <RefreshCw size={14} /> Retry Hardware
        </button>
      </div>
    );
  }

  return (
    <div className={`relative bg-black rounded-2xl overflow-hidden border-2 transition-all duration-500 shadow-2xl aspect-video group ${
        isCooling ? 'border-amber-600 shadow-amber-500/30' :
        isPresenceDetected ? 'border-emerald-500 shadow-emerald-500/40' : 
        isProcessing ? 'border-blue-500 shadow-blue-500/20' : 
        'border-slate-800'
    }`}>
      <video 
        ref={videoRef} 
        autoPlay 
        playsInline 
        muted 
        className={`w-full h-full object-cover transition-opacity duration-700 ${
          facingMode === 'user' ? 'scale-x-[-1]' : ''
        } ${isCooling ? 'opacity-20' : isProcessing ? 'opacity-40' : 'opacity-80'}`} 
      />
      <canvas ref={canvasRef} className="hidden" />
      
      <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between z-10">
        <div className="flex justify-between items-start">
          <div className="flex flex-col gap-2">
            <div className={`flex items-center gap-2 bg-slate-950/95 backdrop-blur-md px-4 py-2 rounded-xl border transition-all duration-500 ${
              isCooling ? 'border-amber-500' :
              isProcessing ? 'border-blue-500 shadow-lg shadow-blue-500/20' : 
              'border-emerald-500/30'
            }`}>
              {isProcessing ? (
                <Loader2 size={14} className="text-blue-400 animate-spin" />
              ) : isCooling ? (
                <AlertTriangle size={14} className="text-amber-400" />
              ) : (
                <Timer size={14} className="text-emerald-500" />
              )}
              <span className={`text-[10px] font-black uppercase tracking-widest ${isCooling ? 'text-amber-400' : isProcessing ? 'text-blue-400' : 'text-white'}`}>
                {isCooling ? 'THROTTLED' : isProcessing ? 'AI SENSING...' : `NEXT SCAN: ${Math.ceil(nextScanIn)}s`}
              </span>
            </div>
          </div>
          
          <div className="flex flex-col items-end gap-2">
            <div className="flex gap-2 pointer-events-auto">
              <button 
                onClick={() => performAnalysis()}
                disabled={isProcessing || frameBuffer.length < 2}
                className={`bg-slate-950/90 border border-slate-800 p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all shadow-xl active:scale-90 disabled:opacity-20`}
                title="Force Sensing Scan"
              >
                <Scan size={18} />
              </button>
              <button 
                onClick={toggleCamera}
                className="bg-slate-950/90 border border-slate-800 p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all shadow-xl active:scale-90"
                title={`Switch Lens`}
              >
                <FlipHorizontal size={18} className={facingMode === 'environment' ? 'rotate-180 transition-transform' : 'transition-transform'} />
              </button>
            </div>
            <div className="bg-slate-950/90 border border-slate-800 px-4 py-2 rounded-xl text-right">
               <span className="text-[7px] font-black text-slate-500 uppercase tracking-widest block italic mb-1">OPT_LENS: {facingMode.toUpperCase()}</span>
               <span className={`text-[11px] font-black uppercase italic tracking-tighter ${isCooling ? 'text-amber-400' : 'text-blue-400'}`}>
                  {lastModelDecision}
               </span>
            </div>
          </div>
        </div>

        {lastAction && Date.now() - lastAction.time < 5000 && (
          <div className="self-center animate-in zoom-in slide-in-from-bottom-12 duration-500">
            <div className={`flex items-center gap-6 px-10 py-6 rounded-[2.5rem] shadow-[0_0_120px_rgba(0,0,0,1)] border-4 ${
              lastAction.type === 'ENTRY' ? 'bg-emerald-600 border-emerald-400' : 'bg-red-600 border-red-400'
            }`}>
              <div className="bg-white p-4 rounded-xl shadow-2xl flex items-center justify-center relative scale-110">
                <div className="absolute -top-3 -right-3 bg-slate-900 text-white w-8 h-8 rounded-full flex items-center justify-center font-black text-xs border-2 border-white shadow-xl">
                  {lastAction.peopleCount}
                </div>
                {lastAction.type === 'ENTRY' ? (
                  <UserPlus size={32} className="text-emerald-600" />
                ) : (
                  <UserMinus size={32} className="text-red-600" />
                )}
              </div>
              <div className="flex flex-col">
                <span className="font-black text-4xl text-white uppercase tracking-tighter italic leading-none">{lastAction.type}</span>
                <span className="text-[9px] text-white/70 font-black uppercase tracking-[0.3em] mt-2 italic">PASSENGER DETECTED</span>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-between items-end">
           <div className="bg-black/90 border border-white/5 p-4 rounded-2xl backdrop-blur-xl">
              <div className="flex items-center gap-4 text-[10px] font-mono">
                <div className={`w-2 h-2 rounded-full ${frameBuffer.length >= BUFFER_SIZE ? 'bg-blue-500' : 'bg-slate-700 animate-pulse'}`} />
                <span className="text-white/70 font-bold">BUF_SYNC: {frameBuffer.length}/{BUFFER_SIZE}</span>
              </div>
           </div>
           <div className="flex items-center gap-3 text-slate-400 bg-slate-950/95 px-5 py-3 rounded-2xl border border-slate-800 shadow-2xl">
             <Activity size={18} className="text-blue-500 animate-pulse" />
             <div className="flex flex-col">
                <span className="text-[10px] font-black text-white tracking-tighter italic leading-tight uppercase">AI Optical Core</span>
                <span className="text-[7px] font-bold text-slate-600 uppercase tracking-widest">SENSING...</span>
             </div>
           </div>
        </div>
      </div>
      
      {isProcessing && (
        <div className="absolute top-0 left-0 w-full h-1 bg-blue-500/80 shadow-[0_0_30px_#3b82f6] animate-scan z-20" />
      )}
      
      {isCooling && (
        <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xl z-30 flex flex-col items-center justify-center text-center p-12">
           <AlertTriangle size={48} className="text-amber-500 mb-6 animate-bounce" />
           <h3 className="text-white font-black uppercase tracking-[0.2em] text-xl mb-4 italic">Quota Refresh</h3>
           <p className="text-slate-400 text-xs max-w-sm leading-relaxed mb-8">AI Vision Core is resetting. Automatic sensing resumes in 60s.</p>
           <div className="flex items-center gap-3 text-amber-500/50 font-black text-[9px] uppercase tracking-widest">
              <RefreshCw size={12} className="animate-spin" />
              RECALIBRATING...
           </div>
        </div>
      )}
    </div>
  );
};
