
import React, { useMemo } from 'react';
import { Zap, MessageCircle, Heart, Sparkles } from 'lucide-react';

export const AnimatedBackground: React.FC = React.memo(() => {
  // Generate random tiles ONCE (stable)
  const tiles = useMemo(() => {
    return Array.from({ length: 24 }).map((_, i) => ({
      id: i,
      delay: `${Math.random() * 5}s`,
      duration: `${18 + Math.random() * 12}s`, // Longer duration 18-30s
      x: Math.random() * 100,
      y: Math.random() * 100,
      rotate: Math.random() * 360,
      scale: 0.5 + Math.random() * 0.5,
      // Ensure no empty icons by adding Sparkles as the 4th option
      icon: i % 4 === 0 ? <Zap size={24} className="text-yellow-500/20" /> : 
            i % 4 === 1 ? <Heart size={24} className="text-pink-500/20" /> : 
            i % 4 === 2 ? <MessageCircle size={24} className="text-blue-500/20" /> : 
                          <Sparkles size={24} className="text-purple-500/20" />
    }));
  }, []);

  return (
    <div className="absolute inset-[-40%] pointer-events-none z-0 overflow-hidden">
        {/* Background Layer with Oversize to prevent gaps during drift */}
        {tiles.map((tile) => (
          <div
            key={tile.id}
            // Reduced opacity (bg-white/3), softer border (border-white/5), more rounded (rounded-3xl)
            // Added transition-transform to ensure smoothness if anything shifts
            className="absolute bg-white/3 backdrop-blur-sm rounded-3xl border border-white/5 flex items-center justify-center animate-float-slow will-change-transform"
            style={{
              left: `${tile.x}%`,
              top: `${tile.y}%`,
              width: '64px',
              height: '64px',
              animationDelay: tile.delay,
              animationDuration: tile.duration,
              // Initial static transform combined with animation
              transform: `rotate(${tile.rotate}deg) scale(${tile.scale})`, 
            }}
          >
            {tile.icon}
          </div>
        ))}
        
        {/* Gradients */}
        <div className="absolute top-[20%] left-[20%] w-[600px] h-[600px] bg-purple-600/10 blur-[120px] rounded-full animate-float will-change-transform" />
        <div className="absolute bottom-[20%] right-[20%] w-[500px] h-[500px] bg-pink-600/10 blur-[120px] rounded-full animate-float-delayed will-change-transform" />
    </div>
  );
});
