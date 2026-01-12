
import React from 'react';
import { Sparkles } from 'lucide-react';
import { AnimatedWelcomeHero } from './AnimatedWelcomeHero';
import { AnimatedBackground } from './AnimatedBackground';

interface WelcomeScreenProps {
  onStart: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onStart }) => {
  return (
    <div className="flex flex-col min-h-screen bg-[#0f0f10] text-white relative overflow-hidden font-sans">
      
      {/* 1. Animated Background (Memoized, Separate Layer) */}
      <AnimatedBackground />

      {/* 2. Hero Content (Text Rotation) */}
      <AnimatedWelcomeHero />

      {/* 3. Header Overlay */}
      <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-50">
        <div className="flex items-center gap-2">
            <span className="text-xl font-bold tracking-tight">DerDateDr</span>
        </div>
        <button 
            onClick={onStart} 
            className="text-sm font-bold text-white bg-gradient-to-r from-purple-600 to-pink-600 px-5 py-2.5 rounded-full shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 hover:opacity-90 transition-all transform hover:scale-105"
        >
            Anmelden
        </button>
      </div>

      {/* 4. Footer Overlay */}
      <div className="absolute bottom-0 left-0 right-0 p-8 pb-12 bg-gradient-to-t from-[#0f0f10] via-[#0f0f10]/80 to-transparent z-50 flex flex-col items-center gap-4 pointer-events-none">
        
        <div className="inline-block bg-white/5 border border-white/10 rounded-full px-4 py-1.5 backdrop-blur-md mb-2">
             <span className="text-[10px] font-bold text-purple-300 tracking-widest uppercase flex items-center gap-2">
                <Sparkles size={10} /> Dein AI Wingman
             </span>
        </div>
        
        <p className="text-center text-[10px] text-gray-600 max-w-xs">
          Mit der Nutzung akzeptierst du unsere AGB & Datenschutz.
        </p>
      </div>

    </div>
  );
};
