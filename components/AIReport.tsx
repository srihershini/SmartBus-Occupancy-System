import React, { useState } from 'react';
import { Sparkles, Loader2 } from 'lucide-react';
import { analyzePassengerFlow } from '../services/geminiService';
import { PassengerLog } from '../types';

interface AIReportProps {
  logs: PassengerLog[];
  totalSeats: number;
  occupancy: number;
}

export const AIReport: React.FC<AIReportProps> = ({ logs, totalSeats, occupancy }) => {
  const [insight, setInsight] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGenerateReport = async () => {
    setLoading(true);
    try {
      const result = await analyzePassengerFlow(logs, totalSeats, occupancy);
      setInsight(result);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gradient-to-r from-purple-50 to-indigo-50 p-6 rounded-xl border border-purple-100 shadow-sm h-full">
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3 text-purple-800">
          <Sparkles size={20} />
          <h3 className="font-semibold">AI Optimization Insights</h3>
        </div>
        
        <button
          onClick={handleGenerateReport}
          disabled={loading || logs.length === 0}
          className="px-4 py-1.5 bg-white hover:bg-purple-100 text-purple-700 text-xs font-medium rounded-full border border-purple-200 transition-colors shadow-sm disabled:opacity-50"
        >
          {loading ? (
            <div className="flex items-center gap-2">
              <Loader2 size={12} className="animate-spin" />
              Analyzing...
            </div>
          ) : (
            "Analyze Flow"
          )}
        </button>
      </div>

      <div className="bg-white/60 min-h-[100px] p-4 rounded-lg border border-purple-100 text-gray-700 text-sm leading-relaxed shadow-inner">
        {insight ? (
          <p className="animate-fade-in">{insight}</p>
        ) : logs.length === 0 ? (
          <p className="text-gray-400 italic">Waiting for passenger data to generate insights...</p>
        ) : (
          <p className="text-gray-400 italic">Click "Analyze Flow" to get real-time suggestions based on simulated sensor data.</p>
        )}
      </div>
      
      <div className="mt-3 flex items-center justify-end gap-2 text-xs text-purple-400">
        <span>Powered by Gemini 3 Flash</span>
      </div>
    </div>
  );
};
