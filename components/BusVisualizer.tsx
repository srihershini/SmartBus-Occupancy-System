
import React from 'react';
import { User } from 'lucide-react';
import { BusConfig } from '../types';

interface BusVisualizerProps {
  occupancy: number;
  config: BusConfig;
}

export const BusVisualizer: React.FC<BusVisualizerProps> = ({ occupancy, config }) => {
  const seats: boolean[] = Array(config.totalSeats).fill(false).map((_, i) => i < occupancy);

  const renderRows = () => {
    const rows = [];
    for (let i = 0; i < config.rows; i++) {
      const rowSeatsLeft = [
        seats[i * 4],
        seats[i * 4 + 1]
      ];
      const rowSeatsRight = [
        seats[i * 4 + 2],
        seats[i * 4 + 3]
      ];

      rows.push(
        <div key={i} className="flex justify-between items-center mb-2 w-full">
          <div className="flex space-x-1">
            {rowSeatsLeft.map((isOccupied, idx) => (
              <Seat key={`l-${i}-${idx}`} isOccupied={!!isOccupied} />
            ))}
          </div>
          <div className="w-10 h-10 bg-slate-800/20 border-l border-r border-slate-700/30 mx-3 flex items-center justify-center">
             <div className="w-0.5 h-full bg-slate-700/10"></div>
          </div>
          <div className="flex space-x-1">
            {rowSeatsRight.map((isOccupied, idx) => (
              <Seat key={`r-${i}-${idx}`} isOccupied={!!isOccupied} />
            ))}
          </div>
        </div>
      );
    }
    return rows;
  };

  return (
    <div className="bg-slate-900 p-8 rounded-2xl shadow-2xl border border-slate-800 w-full max-w-md mx-auto">
      <div className="flex items-center justify-center gap-3 mb-6">
          <div className="h-px w-8 bg-slate-800"></div>
          <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.3em]">Live Seating Map</h3>
          <div className="h-px w-8 bg-slate-800"></div>
      </div>
      
      <div className="border-[6px] border-slate-800 rounded-t-[4rem] rounded-b-2xl p-6 bg-slate-950 relative shadow-inner">
        {/* Driver Area */}
        <div className="flex justify-between items-center mb-8 px-2 border-b border-slate-800 pb-4">
            <div className="w-10 h-10 rounded-xl border-2 border-slate-700 flex items-center justify-center bg-slate-900 shadow-lg">
                <span className="text-[10px] font-black text-slate-500">CAB</span>
            </div>
            <div className="w-8 h-8 rounded-full border-2 border-blue-500/30 flex items-center justify-center bg-blue-900/10">
                <User size={14} className="text-blue-500" />
            </div>
        </div>
        
        {/* Seats */}
        <div className="flex flex-col items-center">
          {renderRows()}
        </div>

        {/* Rear */}
        <div className="mt-8 h-3 bg-slate-800 rounded-full w-full shadow-inner border border-slate-700/50"></div>
      </div>
      
      <div className="flex justify-center gap-8 mt-8 text-[10px] font-bold uppercase tracking-widest">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-blue-500 rounded shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>
          <span className="text-slate-400">Occupied</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-slate-800 rounded border border-slate-700"></div>
          <span className="text-slate-400">Vacant</span>
        </div>
      </div>
    </div>
  );
};

const Seat: React.FC<{ isOccupied: boolean }> = ({ isOccupied }) => (
  <div
    className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-500 ${
      isOccupied
        ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40 transform scale-110'
        : 'bg-slate-800 text-slate-600 border border-slate-700 hover:border-slate-600'
    }`}
  >
    <User size={18} fill={isOccupied ? "currentColor" : "none"} className={isOccupied ? "animate-pulse" : "opacity-30"} />
  </div>
);
