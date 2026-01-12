
import React, { useState } from 'react';
import { Button } from './Button';
import { Crown, Check, X, Zap, Sparkles } from 'lucide-react';
import { startCheckout, SubscriptionPlan } from '../services/billingService';

interface PaywallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PaywallModal: React.FC<PaywallModalProps> = ({ isOpen, onClose }) => {
  const [isBuying, setIsBuying] = useState<SubscriptionPlan | null>(null);
  const [buyError, setBuyError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleBuy = async (plan: SubscriptionPlan) => {
    if (isBuying) return;
    
    setBuyError(null);
    setIsBuying(plan);
    
    try {
      await startCheckout(plan);
    } catch (err: any) {
      setBuyError("Zahlung konnte nicht gestartet werden. Bitte versuche es erneut.");
      setIsBuying(null);
    }
  };

  const FeatureItem = ({ text, active = true, colorClass = "text-green-400", icon: Icon = Check }: { text: string, active?: boolean, colorClass?: string, icon?: any }) => (
    <div className="flex items-center gap-3 mb-3">
      <div className={`${active ? colorClass.replace('text-', 'bg-') + '/20' : 'bg-gray-800/50'} p-1 rounded-full ${active ? colorClass : 'text-gray-600'} shrink-0`}>
        <Icon size={12} strokeWidth={4} />
      </div>
      <span className={`text-xs ${active ? 'text-gray-200' : 'text-gray-500'} font-medium leading-tight text-left`}>{text}</span>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in overflow-hidden">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/90 backdrop-blur-md" 
        onClick={isBuying ? undefined : onClose}
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-5xl bg-[#050505] sm:rounded-[32px] rounded-t-[32px] border border-white/5 shadow-2xl overflow-y-auto max-h-[95vh] animate-slide-up flex flex-col mx-auto">
        
        {/* Close Button */}
        <button 
            onClick={onClose}
            disabled={!!isBuying}
            className="absolute top-6 right-6 p-2 text-gray-500 hover:text-white bg-white/5 rounded-full z-50 hover:bg-white/10 transition-colors disabled:opacity-50"
        >
            <X size={20} />
        </button>

        <div className="p-8 sm:p-12 flex flex-col items-center">

            {/* Pricing Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-4xl mb-10 items-stretch">
                
                {/* 1. ROOKIE CARD */}
                <div className="relative rounded-[28px] bg-[#0f0f10] border border-white/5 p-8 flex flex-col text-left transition-all hover:bg-[#141415]">
                    <div className="mb-6">
                        <h3 className="text-2xl font-bold text-white mb-1">Rookie</h3>
                        <p className="text-gray-500 text-sm">Dein wöchentlicher Boost</p>
                    </div>
                    
                    <div className="text-4xl font-black text-white mb-8">Kostenlos</div>
                    
                    <div className="w-full space-y-1 mb-8 flex-grow">
                        <FeatureItem text="3 Nachrichten / Woche" active={true} colorClass="text-gray-400" />
                        <FeatureItem text="Zugriff auf alle Vibes" active={false} colorClass="text-gray-400" />
                        <FeatureItem text="Smart Screenshot Analyse" active={false} colorClass="text-gray-400" />
                        <FeatureItem text="Ghosting Rescue" active={false} colorClass="text-gray-400" />
                    </div>
                    
                    <button disabled className="w-full py-4 rounded-2xl bg-white/5 text-gray-500 text-sm font-bold border border-white/5">
                        Aktueller Plan
                    </button>
                </div>

                {/* 2. DOKTOR CARD */}
                <div className="relative rounded-[28px] bg-[#0f0f10] border border-pink-500/30 p-8 flex flex-col text-left transition-all hover:bg-[#141415] shadow-[0_0_40px_rgba(236,72,153,0.1)]">
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-purple-600 to-pink-600 text-white text-[11px] font-black px-4 py-1.5 rounded-full shadow-xl whitespace-nowrap tracking-wider">
                        BESTES ANGEBOT
                    </div>
                    
                    <div className="mb-6">
                        <h3 className="text-2xl font-bold text-[#EC4899] mb-1 flex items-center gap-2">
                            Doktor <Crown size={20} className="text-yellow-500 fill-yellow-500" />
                        </h3>
                        <p className="text-gray-500 text-sm">Unbegrenzt für Pros</p>
                    </div>

                    <div className="flex items-baseline gap-1 mb-8">
                        <span className="text-4xl font-black text-[#EC4899]">€19.99</span>
                        <span className="text-gray-500 text-sm font-medium">/Monat</span>
                    </div>

                    <div className="w-full space-y-1 mb-8 flex-grow">
                        <FeatureItem text="UNBEGRENZTE Nachrichten" colorClass="text-pink-500" icon={Sparkles} />
                        <FeatureItem text="Zugriff auf alle Vibes" colorClass="text-pink-500" />
                        <FeatureItem text="Smart Screenshot Analyse" colorClass="text-pink-500" />
                        <FeatureItem text="Ghosting Rescue" colorClass="text-pink-500" />
                    </div>

                    <Button 
                        fullWidth 
                        onClick={() => handleBuy('doktor')}
                        isLoading={isBuying === 'doktor'}
                        disabled={!!isBuying}
                        className="py-4 rounded-2xl bg-[#EC4899] text-white hover:bg-pink-600 border-none text-sm font-bold shadow-lg shadow-pink-500/20"
                    >
                        Upgrade
                    </Button>
                </div>

            </div>

            {/* Error Message */}
            {buyError && (
                <div className="mb-6 px-6 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm animate-fade-in flex items-center gap-2">
                    <X size={16} />
                    {buyError}
                </div>
            )}

            <p className="text-[11px] text-gray-600 max-w-xs mx-auto leading-relaxed text-center">
                    Jederzeit kündbar. Sichere Zahlung via Stripe.
                    <br />Mit dem Kauf stimmst du den AGB zu.
                </p>

        </div>
      </div>
    </div>
  );
};
