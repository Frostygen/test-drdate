import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  active?: boolean;
}

export const Card: React.FC<CardProps> = ({ children, className = '', onClick, active }) => {
  return (
    <div 
      onClick={onClick}
      className={`
        backdrop-blur-md bg-gray-900/60 border 
        ${active ? 'border-purple-500 ring-1 ring-purple-500/50 bg-gray-800/80' : 'border-white/10 hover:border-white/20'} 
        rounded-2xl p-5 transition-all duration-300
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
    >
      {children}
    </div>
  );
};