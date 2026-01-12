
import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { X, LogOut, FileText, Shield, User, Crown, CheckCircle2, AlertCircle } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
  tier: string;
  creditsLabel: string;
  creditsValue: string;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ 
  isOpen, 
  onClose, 
  onLogout, 
  tier,
  creditsLabel,
  creditsValue
}) => {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    if (isOpen) {
      // 1. Initial Fetch
      supabase.auth.getSession().then(({ data }) => {
        const user = data.session?.user;
        setUserEmail(user?.email ?? null);
        setIsEmailVerified(Boolean(user?.email_confirmed_at));
      });

      // 2. Subscription for updates (e.g. if user verifies email in background)
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        const user = session?.user;
        setUserEmail(user?.email ?? null);
        setIsEmailVerified(Boolean(user?.email_confirmed_at));
      });

      return () => {
        subscription.unsubscribe();
      };
    }
  }, [isOpen]);

  const handleLogoutClick = async () => {
      console.log("[logout] clicked");
      if (isLoggingOut) return;
      setIsLoggingOut(true);

      // Call the passed logout handler (which should handle the robust logout logic)
      // We wrap it here to manage loading state in the modal if needed, 
      // but mostly to ensure we disable the button.
      try {
          await onLogout();
      } catch (e) {
          console.error("Logout failed in modal wrapper:", e);
      } finally {
           // We might close the modal or redirect, so state update might be on unmounted component
           // but it's safe to do if we are still here.
           setIsLoggingOut(false);
           onClose();
      }
  };

  if (!isOpen) return null;

  const version = "1.0.0"; // Could be from process.env

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in overflow-hidden">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-md" 
        onClick={isLoggingOut ? undefined : onClose} 
      />

      {/* Sheet Container */}
      <div className="relative w-full max-w-sm bg-[#131315] sm:rounded-3xl rounded-t-3xl border border-gray-800 shadow-2xl overflow-y-auto max-h-[90vh] animate-slide-up flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-800">
            <h2 className="text-lg font-bold text-white">Einstellungen</h2>
            <button 
                onClick={onClose}
                disabled={isLoggingOut}
                className="p-2 text-gray-500 hover:text-white bg-white/5 rounded-full hover:bg-white/10 transition-colors disabled:opacity-50"
            >
                <X size={20} />
            </button>
        </div>

        <div className="p-6 space-y-6">
            
            {/* Account Info Card */}
            <div className="bg-[#18181b] rounded-2xl p-5 border border-gray-800">
                <div className="flex justify-between items-start mb-1">
                    <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">Angemeldet als</p>
                    
                    {/* Verified Badge */}
                    {userEmail && (
                        <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border ${
                            isEmailVerified 
                                ? 'bg-green-500/10 text-green-400 border-green-500/20' 
                                : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
                        }`}>
                            {isEmailVerified ? (
                                <>
                                    <CheckCircle2 size={10} />
                                    <span>Verifiziert</span>
                                </>
                            ) : (
                                <>
                                    <AlertCircle size={10} />
                                    <span>Nicht verifiziert</span>
                                </>
                            )}
                        </div>
                    )}
                </div>
                
                <div className="text-white font-medium truncate">
                    {userEmail || "Nicht angemeldet"}
                </div>
            </div>

            {/* Membership Card */}
            <div className="bg-[#18181b] rounded-2xl p-5 border border-gray-800 space-y-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-400">
                        {tier === 'free' ? <User size={20} /> : <Crown size={20} />}
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">Mitgliedschaft</p>
                        <h3 className="text-white font-bold capitalize">{tier === 'free' ? 'Rookie (Free)' : tier}</h3>
                    </div>
                </div>
                <div className="h-px bg-gray-800 w-full" />
                <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-400">{creditsLabel}</span>
                    <span className="text-sm font-bold text-white">{creditsValue}</span>
                </div>
            </div>

            {/* Links */}
            <div className="space-y-2">
                <button className="w-full flex items-center justify-between p-4 rounded-xl bg-[#18181b] hover:bg-[#202024] transition-colors border border-gray-800 group">
                    <div className="flex items-center gap-3">
                        <Shield size={18} className="text-gray-500 group-hover:text-white transition-colors" />
                        <span className="text-sm font-medium text-gray-300 group-hover:text-white">Datenschutz</span>
                    </div>
                </button>
                <button className="w-full flex items-center justify-between p-4 rounded-xl bg-[#18181b] hover:bg-[#202024] transition-colors border border-gray-800 group">
                    <div className="flex items-center gap-3">
                        <FileText size={18} className="text-gray-500 group-hover:text-white transition-colors" />
                        <span className="text-sm font-medium text-gray-300 group-hover:text-white">AGB</span>
                    </div>
                </button>
            </div>

            {/* Version */}
            <div className="text-center pt-2 pb-4">
                <p className="text-[10px] text-gray-600 font-mono">Version {version}</p>
            </div>

            {/* Logout */}
            <Button 
                variant="danger" 
                fullWidth 
                onClick={handleLogoutClick}
                isLoading={isLoggingOut}
                disabled={isLoggingOut}
                className="flex items-center justify-center gap-2"
            >
                {!isLoggingOut && <LogOut size={18} />}
                {isLoggingOut ? 'Melde ab...' : 'Abmelden'}
            </Button>

        </div>
      </div>
    </div>
  );
};
