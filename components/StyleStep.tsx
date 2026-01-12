import React from 'react';
import { Card } from './Card';
import { RizzStyle } from '../types';
import { Zap, Heart, MessageCircle, Brain, Flame } from 'lucide-react';

interface StyleStepProps {
  selectedStyle: RizzStyle;
  onSelect: (style: RizzStyle) => void;
}

const styles = [
  {
    id: RizzStyle.FUNNY,
    label: 'Verspielt / Witzig',
    description: 'Bring sie zum Lachen. Hohes Risiko, hoher Gewinn.',
    icon: <Zap className="text-yellow-400" size={24} />,
    gradient: 'from-yellow-400/20 to-orange-500/20'
  },
  {
    id: RizzStyle.CHARMING,
    label: 'Charmant',
    description: 'Gentleman-Vibe. Komplimente, aber mit Klasse.',
    icon: <Heart className="text-pink-400" size={24} />,
    gradient: 'from-pink-400/20 to-red-500/20'
  },
  {
    id: RizzStyle.DIRECT,
    label: 'Direkt / Selbstbewusst',
    description: 'Komm zum Punkt. Zeig Selbstvertrauen.',
    icon: <MessageCircle className="text-blue-400" size={24} />,
    gradient: 'from-blue-400/20 to-cyan-500/20'
  },
  {
    id: RizzStyle.DEEP,
    label: 'Intellektuell',
    description: 'Kein Smalltalk. Für Profile mit Tiefe.',
    icon: <Brain className="text-purple-400" size={24} />,
    gradient: 'from-purple-400/20 to-indigo-500/20'
  },
  {
    id: RizzStyle.TOXIC,
    label: 'Push-Pull',
    description: 'Tease sie. Erzeuge Spannung. Vorsichtig nutzen.',
    icon: <Flame className="text-red-500" size={24} />,
    gradient: 'from-red-500/20 to-orange-900/20'
  }
];

export const StyleStep: React.FC<StyleStepProps> = ({ selectedStyle, onSelect }) => {
  return (
    <div className="space-y-4 animate-fade-in">
      <h2 className="text-xl font-bold text-center mb-6">Wähle deinen Vibe</h2>
      <div className="grid gap-4">
        {styles.map((style) => (
          <Card 
            key={style.id}
            active={selectedStyle === style.id}
            onClick={() => onSelect(style.id)}
            className={`flex items-center gap-4 transition-all hover:scale-[1.02] bg-gradient-to-r ${selectedStyle === style.id ? style.gradient : ''}`}
          >
            <div className={`p-3 rounded-xl bg-gray-900 border border-white/5`}>
              {style.icon}
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-gray-100">{style.label}</h3>
              <p className="text-sm text-gray-400">{style.description}</p>
            </div>
            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedStyle === style.id ? 'border-purple-500' : 'border-gray-600'}`}>
              {selectedStyle === style.id && <div className="w-2.5 h-2.5 rounded-full bg-purple-500" />}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};