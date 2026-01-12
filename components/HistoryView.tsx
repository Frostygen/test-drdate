
import React, { useState } from 'react';
import { HistoryEntry } from '../types';
import { Card } from './Card';
import { Trash2, Copy, Zap, Heart, MessageCircle, Brain, Flame } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { ConfirmDialog } from './ConfirmDialog';

interface HistoryViewProps {
  history: HistoryEntry[];
  onClear: () => void; // Parent handles local state clear, we trigger DB clear
}

// Helper for Vibe Badge & Accent Colors
const getVibeStyle = (vibe: string) => {
  const normalized = vibe.toLowerCase().trim();
  switch (normalized) {
    case 'verspielt':
    case 'funny':
      return { 
          label: 'Verspielt', 
          icon: <Zap size={12} className="text-yellow-400" />, 
          badgeColor: 'text-yellow-400 bg-yellow-400/10',
          accentBorder: 'border-l-yellow-400'
      };
    case 'charmant':
    case 'charming':
      return { 
          label: 'Charmant', 
          icon: <Heart size={12} className="text-pink-400" />, 
          badgeColor: 'text-pink-400 bg-pink-400/10',
          accentBorder: 'border-l-pink-400'
      };
    case 'direkt':
    case 'direct':
      return { 
          label: 'Direkt', 
          icon: <MessageCircle size={12} className="text-blue-400" />, 
          badgeColor: 'text-blue-400 bg-blue-400/10',
          accentBorder: 'border-l-blue-400'
      };
    case 'intellektuell':
    case 'deep':
      return { 
          label: 'Intellektuell', 
          icon: <Brain size={12} className="text-indigo-400" />, 
          badgeColor: 'text-indigo-400 bg-indigo-400/10',
          accentBorder: 'border-l-indigo-400'
      };
    case 'push_pull':
    case 'toxic':
      return { 
          label: 'Push-Pull', 
          icon: <Flame size={12} className="text-red-400" />, 
          badgeColor: 'text-red-400 bg-red-400/10',
          accentBorder: 'border-l-red-400'
      };
    default:
      return { 
          label: normalized, 
          icon: <Zap size={12} />, 
          badgeColor: 'text-gray-400 bg-gray-800',
          accentBorder: 'border-l-gray-600'
      };
  }
};

export const HistoryView: React.FC<HistoryViewProps> = ({ history, onClear }) => {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteHistory = async () => {
    setIsDeleting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { error } = await supabase
          .from('requests')
          .delete()
          .eq('user_id', session.user.id);

        if (error) throw error;

        // Success: Clear local state via parent callback
        onClear();
      }
    } catch (err: any) {
      console.error("Failed to delete history:", err);
      alert("Fehler beim Löschen des Verlaufs: " + (err.message || "Unbekannter Fehler"));
    } finally {
      setIsDeleting(false);
      setIsConfirmOpen(false);
    }
  };

  if (history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center px-6 animate-fade-in">
        <div className="w-20 h-20 bg-gray-800/50 rounded-full flex items-center justify-center mb-6">
          <Clock size={40} className="text-gray-600" />
        </div>
        <h3 className="text-xl font-bold text-gray-300 mb-2">Noch kein Verlauf</h3>
        <p className="text-gray-500 max-w-xs">
          Deine generierten Rizz-Nachrichten erscheinen hier, damit du sie später wiederfindest.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in pb-20">
      <ConfirmDialog 
        isOpen={isConfirmOpen}
        title="Verlauf löschen?"
        description="Willst du wirklich alle generierten Nachrichten löschen? Das kann nicht rückgängig gemacht werden."
        confirmText="Alles löschen"
        onConfirm={handleDeleteHistory}
        onCancel={() => setIsConfirmOpen(false)}
        isLoading={isDeleting}
      />

      <div className="flex items-center justify-between mb-2">
        <h2 className="text-2xl font-bold">Verlauf</h2>
        <button 
          onClick={() => setIsConfirmOpen(true)}
          className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 px-3 py-1.5 rounded-lg hover:bg-red-500/10 transition-colors"
        >
          <Trash2 size={12} /> Löschen
        </button>
      </div>

      <div className="space-y-4">
        {history.map((entry) => {
          // Safe Access Logic
          const responses = Array.isArray(entry.generated_responses) ? entry.generated_responses : [];
          
          const vibe = getVibeStyle(entry.selected_vibe || 'verspielt');
          
          // Determine if we have valid metadata to show
          const hasMetadata = !!entry.profile_data.name;
          const metadataText = entry.profile_data.name;

          return (
            <div key={entry.id} className="relative group">
              {/* Vertical line connecting timeline items */}
              <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-800 -z-10 group-last:hidden"></div>
              
              <Card className={`mb-6 !p-0 overflow-hidden border border-white/5 bg-[#18181b] border-l-4 ${vibe.accentBorder}`}>
                
                {/* 1. Header: Time & Vibe */}
                <div className="px-4 py-3 flex justify-between items-center bg-white/2 border-b border-white/5">
                    <div className="flex flex-col">
                        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                            {new Date(entry.timestamp).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })} • {new Date(entry.timestamp).toLocaleTimeString('de-DE', { hour: '2-digit', minute:'2-digit' })}
                        </span>
                        {/* Secondary Metadata */}
                        {hasMetadata && (
                            <span className="text-[10px] text-gray-600 truncate max-w-[150px] mt-0.5">
                                {metadataText}
                            </span>
                        )}
                    </div>
                    
                    {/* Vibe Badge */}
                    <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full ${vibe.badgeColor} border border-white/5`}>
                        {vibe.icon}
                        <span className="text-[10px] font-bold uppercase tracking-wide">{vibe.label}</span>
                    </div>
                </div>

                {/* 2. Body: All Responses */}
                <div className="divide-y divide-white/5">
                    {responses.length === 0 ? (
                         <div className="p-4 text-xs text-gray-500 italic text-center">Keine Nachrichten verfügbar</div>
                    ) : (
                        responses.map((res, idx) => (
                            <div key={idx} className="p-4 hover:bg-white/5 transition-colors group/response relative">
                                <div className="pr-8">
                                    <p className="text-sm text-gray-200 font-medium leading-relaxed">
                                        "{res.text}"
                                    </p>
                                    {res.explanation && (
                                        <p className="text-[10px] text-gray-500 mt-1.5">
                                            {res.explanation}
                                        </p>
                                    )}
                                </div>
                                
                                {/* Copy Button (absolute positioned per item) */}
                                <button 
                                    className="absolute top-4 right-4 p-1.5 text-gray-600 hover:text-white hover:bg-gray-700 rounded-lg transition-all"
                                    onClick={() => navigator.clipboard.writeText(res.text)}
                                    title="Nachricht kopieren"
                                >
                                    <Copy size={14} />
                                </button>
                            </div>
                        ))
                    )}
                </div>

              </Card>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Helper icon for empty state
function Clock({ size, className }: { size: number, className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}
