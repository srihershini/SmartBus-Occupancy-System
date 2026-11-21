import React from 'react';
import { Plus, Minus, RefreshCw, Cpu, Radio, Camera, Zap } from 'lucide-react';

interface ControlsProps {
  onEnter: () => void;
  onExit: () => void;
  onReset: () => void;
  onSimulate: () => void;
  occupancy: number;
  totalSeats: number;
  disabled: boolean;
  cameraActive: boolean;
  setCameraActive: (active: boolean) => void;
}

export const Controls: React.FC<ControlsProps> = ({
  onEnter,
  onExit,
  onReset,
  onSimulate,
  occupancy,
  totalSeats,
  disabled,
  cameraActive,
  setCameraActive,
}) => {
  return (
    <div className="bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-800">
      <div className="flex items-center justify-between mb-4">
         <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest">System Controls</h3>
         <div className="flex items-center gap-1 text-[10px] font-mono bg-emerald-900/30 text-emerald-400 px-2 py-1 rounded border border-emerald-800/50">
            <Cpu size={12} />
            <span>AI CORE READY</span>
         </div>
      </div>

      <button
        onClick={() => setCameraActive(!cameraActive)}
        className={`w-full mb-4 p-3 rounded-xl border flex items-center gap-3 transition-all ${
          cameraActive 
          ? 'bg-blue-600/10 border-blue-500/50 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.1)]' 
          : 'bg-slate-800/30 border-slate-800 text-slate-500 hover:bg-slate-800'
        }`}
      >
        <div className={`p-2 rounded-lg ${cameraActive ? 'bg-blue-600 text-white' : 'bg-slate-700'}`}>
          <Camera size={18} />
        </div>
        <div className="flex flex-col items-start text-left">
          <span className="text-xs font-bold">{cameraActive ? 'Optical Sensor Active' : 'Enable Optical Sensor'}</span>
          <span className="text-[9px] opacity-60">Real-time Vision Processing</span>
        </div>
        <div className={`ml-auto w-8 h-4 rounded-full relative transition-colors ${cameraActive ? 'bg-blue-600' : 'bg-slate-700'}`}>
          <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${cameraActive ? 'left-4.5' : 'left-0.5'}`} />
        </div>
      </button>

      <div className="grid grid-cols-2 gap-3 mb-6">
        <button
          onClick={onEnter}
          disabled={disabled || occupancy >= totalSeats}
          className="flex flex-col items-center justify-center p-3 bg-slate-800 hover:bg-slate-750 text-slate-100 rounded-lg border border-slate-700 transition-all disabled:opacity-20 active:scale-95"
        >
          <Plus size={24} className="mb-1 text-blue-400" />
          <span className="font-bold text-[10px] uppercase">Entry</span>
        </button>

        <button
          onClick={onExit}
          disabled={disabled || occupancy <= 0}
          className="flex flex-col items-center justify-center p-3 bg-slate-800 hover:bg-slate-750 text-slate-100 rounded-lg border border-slate-700 transition-all disabled:opacity-20 active:scale-95"
        >
          <Minus size={24} className="mb-1 text-orange-400" />
          <span className="font-bold text-[10px] uppercase">Exit</span>
        </button>
      </div>

      <div className="space-y-2 border-t border-slate-800 pt-4">
        <button
          onClick={onSimulate}
          className="w-full flex items-center justify-center gap-2 p-2.5 bg-slate-800/50 hover:bg-slate-800 text-amber-400 border border-amber-900/30 rounded-lg transition-colors text-xs font-bold"
        >
          <Zap size={14} />
          SIMULATE SENSOR BURST
        </button>
        
        <button
          onClick={onReset}
          className="w-full flex items-center justify-center gap-2 p-2 text-slate-600 hover:text-slate-400 hover:bg-slate-800/50 rounded-lg transition-colors text-[10px] uppercase tracking-widest font-bold"
        >
          <RefreshCw size={12} />
          Reset Tracker
        </button>
      </div>
    </div>
  );
};