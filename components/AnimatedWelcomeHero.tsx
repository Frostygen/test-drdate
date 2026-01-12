
import React, { useEffect, useState } from 'react';

interface HeroMessage {
  title: string;
  subtitle: string;
}

const MESSAGES: HeroMessage[] = [
  { title: "Nie wieder sprachlos.", subtitle: "Der perfekte Opener für jedes Match." },
  { title: "Dein Dating Upgrade.", subtitle: "Mehr Antworten, bessere Dates." },
  { title: "Schluss mit Ghosting.", subtitle: "Antworten, die wirklich funktionieren." },
];

export const AnimatedWelcomeHero: React.FC = () => {
  const [index, setIndex] = useState(0);
  const [fade, setFade] = useState(true);

  // Auto-rotate messages
  useEffect(() => {
    const interval = setInterval(() => {
      setFade(false);
      setTimeout(() => {
        setIndex((prev) => (prev + 1) % MESSAGES.length);
        setFade(true);
      }, 500); // Wait for fade out
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="absolute inset-0 flex flex-col justify-center items-center text-center z-10 p-6 pointer-events-none">
      
      {/* Static Logo Part (Restored Heart with 3 Dots) */}
      <div className="mb-8 relative group cursor-pointer pointer-events-auto">
          <div className="absolute inset-0 bg-purple-500 blur-2xl opacity-20 group-hover:opacity-40 transition-opacity duration-1000 animate-pulse-glow"></div>
          <div className="relative w-24 h-24 mx-auto">
              <svg viewBox="0 0 24 24" fill="none" className="w-full h-full drop-shadow-2xl">
              <defs>
                  <linearGradient id="heroLogoGradient" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#d946ef" />
                  <stop offset="1" stopColor="#ec4899" />
                  </linearGradient>
              </defs>
              <path 
                  d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" 
                  fill="url(#heroLogoGradient)" 
              />
              <circle cx="8.5" cy="10" r="0.85" fill="white" />
              <circle cx="12" cy="10" r="0.85" fill="white" />
              <circle cx="15.5" cy="10" r="0.85" fill="white" />
              </svg>
          </div>
      </div>

      {/* Dynamic Text */}
      <div className={`transition-all duration-700 ease-in-out transform ${fade ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="px-4"> 
              <h1 className="text-4xl sm:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-purple-100 to-gray-400 tracking-tight leading-[1.1] mb-4 overflow-visible pb-1">
                  {MESSAGES[index].title}
              </h1>
          </div>
          <p className="text-gray-400 text-lg sm:text-xl max-w-md mx-auto leading-relaxed px-4">
              {MESSAGES[index].subtitle}
          </p>
      </div>

    </div>
  );
};
