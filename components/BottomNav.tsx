
import React from 'react';
import { Clock, Plus, Settings } from 'lucide-react';

interface BottomNavProps {
  activeTab: 'rizz' | 'history';
  onTabChange: (tab: 'rizz' | 'history') => void;
  onNewRizz: () => void;
  onOpenSettings: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onTabChange, onNewRizz, onOpenSettings }) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 h-[70px] bg-[#0f0f10]/95 backdrop-blur-xl border-t border-white/5 flex justify-between items-end pb-3 px-10 z-50">
      {/* Left: History */}
      <button 
        onClick={() => onTabChange('history')}
        className="flex flex-col items-center gap-1.5 w-16 group transition-all"
      >
        <div className={`p-1 rounded-full transition-all ${activeTab === 'history' ? 'bg-pink-500/10' : ''}`}>
          <Clock 
            size={22} 
            className={`transition-colors duration-300 ${activeTab === 'history' ? 'text-pink-400' : 'text-gray-500 group-hover:text-gray-300'}`} 
          />
        </div>
        <span className={`text-[10px] font-bold uppercase tracking-wide transition-colors duration-300 ${activeTab === 'history' ? 'text-pink-400' : 'text-gray-600'}`}>
          Verlauf
        </span>
      </button>

      {/* Center: FAB (New Rizz) */}
      <div className="relative -top-6">
        <button 
          onClick={onNewRizz}
          className="w-14 h-14 rounded-full bg-gradient-to-b from-[#D946EF] to-[#EC4899] flex items-center justify-center shadow-lg shadow-pink-500/30 hover:shadow-pink-500/50 hover:scale-105 active:scale-95 transition-all duration-300 border-[4px] border-[#0f0f10] group"
        >
          <Plus size={28} className="text-white group-hover:rotate-90 transition-transform duration-300" strokeWidth={2.5} />
        </button>
      </div>

      {/* Right: Settings */}
      <button 
        onClick={onOpenSettings}
        className="flex flex-col items-center gap-1.5 w-16 group transition-all"
      >
        <div className="p-1 rounded-full transition-all hover:bg-white/5">
          <Settings 
            size={22} 
            className="text-gray-500 group-hover:text-gray-300 transition-colors duration-300"
          />
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wide text-gray-600 group-hover:text-gray-400 transition-colors duration-300">
          Einstellung
        </span>
      </button>
    </div>
  );
};
