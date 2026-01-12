import React, { useState } from 'react';
import { Card } from './Card';
import { GeneratedRizz } from '../types';
import { Copy, Check, ThumbsUp, ThumbsDown } from 'lucide-react';
import { Button } from './Button';

interface ResultStepProps {
  results: GeneratedRizz[];
  onReset: () => void;
}

export const ResultStep: React.FC<ResultStepProps> = ({ results, onReset }) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Dein Rizz ist fertig 🪄</h2>
        <Button variant="ghost" onClick={onReset} className="text-sm py-1 px-3">
          Neue Suche
        </Button>
      </div>

      <div className="space-y-6">
        {results.map((item, index) => (
          <div key={index} className="relative group">
            {/* Risk Badge */}
            <div className="absolute -top-3 right-4 z-10">
               <span className={`
                 text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider border shadow-sm backdrop-blur-sm
                 ${item.riskScore > 7 ? 'bg-red-500/20 text-red-400 border-red-500/30' : 
                   item.riskScore > 4 ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' :
                   'bg-green-500/20 text-green-400 border-green-500/30'}
               `}>
                 Risiko: {item.riskScore}/10
               </span>
            </div>

            <Card className="pt-8 pb-4 border-l-4 border-l-purple-500">
              <p className="text-lg font-medium text-white mb-4 leading-relaxed font-sans">
                "{item.text}"
              </p>
              
              <div className="bg-gray-950/50 rounded-lg p-3 mb-4 border border-white/5">
                <p className="text-xs text-gray-400 flex gap-2">
                  <span className="font-bold text-purple-400 shrink-0">Strategie:</span>
                  {item.explanation}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-white/5 pt-3 mt-2">
                <div className="flex gap-2">
                  <button className="p-2 hover:bg-white/5 rounded-full text-gray-500 hover:text-green-400 transition-colors">
                    <ThumbsUp size={18} />
                  </button>
                  <button className="p-2 hover:bg-white/5 rounded-full text-gray-500 hover:text-red-400 transition-colors">
                    <ThumbsDown size={18} />
                  </button>
                </div>
                
                <button
                  onClick={() => handleCopy(item.text, index)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm transition-all shadow-sm ${
                    copiedIndex === index 
                      ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                      : 'bg-white/10 text-white hover:bg-white/20 border border-white/10'
                  }`}
                >
                  {copiedIndex === index ? (
                    <>
                      <Check size={16} /> Kopiert
                    </>
                  ) : (
                    <>
                      <Copy size={16} /> Kopieren
                    </>
                  )}
                </button>
              </div>
            </Card>
          </div>
        ))}
      </div>
      
      <div className="h-4"></div> {/* Spacer for bottom actions */}
    </div>
  );
};