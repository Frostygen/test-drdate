import React, { useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { Button } from './Button';
import { Mail, Lock, ArrowRight, Chrome, ChevronRight, Sparkles } from 'lucide-react';

interface AuthScreenProps {
  onAuthSuccess: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [isResetMode, setIsResetMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        
        if (data.user && !data.session) {
          setInfo("Registrierung erfolgreich! Bitte überprüfe deine E-Mails.");
          setLoading(false);
          return;
        }
      }
      onAuthSuccess();
    } catch (err: any) {
      setError(err.message || 'Authentifizierung fehlgeschlagen.');
    } finally {
      if (!info) setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);

    if (!email) {
      setError("Bitte gib deine Email-Adresse ein.");
      setLoading(false);
      return;
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `https://app.derdatedr.de/reset-password`,
      });
      if (error) throw error;
      setInfo("Link gesendet! Überprüfe deine Emails.");
    } catch (err: any) {
      setError(err.message || 'Fehler beim Senden der Anfrage.');
    } finally {
      setLoading(false);
    }
  };

  const handleSocialMock = () => {
    alert("Social Login erfordert eine konfigurierte Domain.");
  };

  // ------------------------------------------------------------------
  // BACKGROUND
  // ------------------------------------------------------------------
  const Background = () => (
    <>
      <div className="absolute inset-0 bg-[#0f0f10]"></div>
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none z-0 mix-blend-overlay"></div>
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-purple-600/20 blur-[120px] rounded-full animate-float pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-pink-600/10 blur-[120px] rounded-full animate-float-delayed pointer-events-none" />
      <div className="absolute top-[40%] left-[50%] -translate-x-1/2 w-[300px] h-[300px] bg-indigo-500/10 blur-[100px] rounded-full animate-pulse-glow pointer-events-none" />
    </>
  );

  // ------------------------------------------------------------------
  // LOGO
  // ------------------------------------------------------------------
  const Logo = () => (
    <div className="flex flex-col items-center justify-center mb-8">
      <div className="relative w-20 h-20 mb-3 group transition-transform duration-500 hover:scale-105">
          {/* Glow */}
          <div className="absolute inset-0 bg-gradient-to-tr from-purple-500 to-pink-500 blur-xl opacity-50 group-hover:opacity-75 transition-opacity duration-500"></div>
          
          <svg viewBox="0 0 24 24" fill="none" className="relative w-full h-full drop-shadow-2xl">
            <defs>
              <linearGradient id="authLogoGradient" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                <stop stopColor="#d946ef" />
                <stop offset="1" stopColor="#ec4899" />
              </linearGradient>
            </defs>
            <path 
              d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" 
              fill="url(#authLogoGradient)" 
            />
            <circle cx="8.5" cy="10" r="0.85" fill="white" />
            <circle cx="12" cy="10" r="0.85" fill="white" />
            <circle cx="15.5" cy="10" r="0.85" fill="white" />
          </svg>
      </div>
      <h1 className="text-3xl font-black tracking-tight text-white drop-shadow-sm">
        DerDateDr
      </h1>
      <div className="flex items-center gap-2 mt-1">
        <span className="h-[1px] w-8 bg-gradient-to-r from-transparent to-purple-500"></span>
        <span className="text-[10px] uppercase font-bold text-purple-400 tracking-[0.3em]">
          Dein AI Wingman
        </span>
        <span className="h-[1px] w-8 bg-gradient-to-l from-transparent to-purple-500"></span>
      </div>
    </div>
  );

  // ------------------------------------------------------------------
  // PASSWORD RESET VIEW
  // ------------------------------------------------------------------
  if (isResetMode) {
    return (
      <div className="flex flex-col min-h-screen relative overflow-hidden items-center justify-center p-6">
        <Background />
        
        <div className="w-full max-w-sm relative z-10 animate-fade-in-up">
           <div className="relative group rounded-3xl p-[1px] bg-gradient-to-b from-white/20 via-white/5 to-transparent shadow-2xl shadow-purple-900/20">
             <div className="bg-[#131315]/80 backdrop-blur-2xl rounded-[23px] p-8 relative overflow-hidden">
               
               <div className="text-center space-y-2 mb-8">
                 <h2 className="text-xl font-bold text-white">Passwort Reset</h2>
                 <p className="text-gray-400 text-sm">Wir schicken dir einen Link zu.</p>
               </div>

               <form onSubmit={handlePasswordReset} className="space-y-4">
                 <div className="group relative">
                   <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
                     <Mail className="h-5 w-5 text-gray-500 group-focus-within:text-purple-400 transition-colors" />
                   </div>
                   <input
                     type="email"
                     placeholder="Deine Email"
                     value={email}
                     onChange={(e) => setEmail(e.target.value)}
                     className="block w-full rounded-xl bg-white/5 border border-white/10 pl-11 pr-4 py-4 text-white placeholder-gray-500 focus:border-purple-500/50 focus:bg-white/10 focus:ring-0 transition-all outline-none"
                     required
                   />
                 </div>

                 {error && <p className="text-red-400 text-sm text-center bg-red-500/10 p-2 rounded-lg">{error}</p>}
                 {info && <p className="text-green-400 text-sm text-center bg-green-500/10 p-2 rounded-lg">{info}</p>}

                 <Button type="submit" fullWidth isLoading={loading} className="py-4 shadow-lg shadow-purple-500/20">
                   Link senden
                 </Button>
               </form>

               <div className="text-center mt-6">
                 <button 
                   onClick={() => { setIsResetMode(false); setError(null); setInfo(null); }}
                   className="text-sm text-gray-400 hover:text-white transition-colors flex items-center justify-center gap-2 mx-auto"
                 >
                   <ArrowRight size={14} className="rotate-180" /> Zurück zum Login
                 </button>
               </div>
             </div>
           </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // LOGIN / REGISTER VIEW
  // ------------------------------------------------------------------
  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden items-center justify-center p-4">
      <Background />

      <div className="w-full max-w-sm relative z-10 animate-fade-in-up">
        
        {/* Card Wrapper with Gradient Border */}
        <div className="relative group rounded-[32px] p-[1px] bg-gradient-to-b from-white/10 via-white/5 to-transparent shadow-2xl shadow-black/80">
          
          <div className="bg-[#131315]/60 backdrop-blur-xl rounded-[31px] p-8 relative overflow-hidden">
            {/* Top Gloss Highlight */}
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
            
            <Logo />

            <div className="text-center space-y-2 mb-8">
              <h2 className="text-2xl font-bold text-white tracking-tight">
                {isLogin ? 'Willkommen zurück' : 'Konto erstellen'}
              </h2>
              <p className="text-gray-400 text-sm font-medium">
                {isLogin ? 'Bereit für mehr Matches?' : 'Starte jetzt mit 3 kostenlosen Credits.'}
              </p>
            </div>

            {/* Social Buttons */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              <button 
                onClick={handleSocialMock}
                className="relative overflow-hidden bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 text-white py-3.5 rounded-2xl flex items-center justify-center gap-2 transition-all duration-300 group"
              >
                {/* Fallback Apple Icon since it might not be in Lucide standard set sometimes, but assuming it is per user code */}
                <svg className="w-5 h-5 fill-white group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                  <path d="M17.05 20.28c-.98.95-2.05.88-3.08.35-1.09-.56-2.09-.48-3.08.02-1.06.53-2.29.38-3.08-.35-1.63-1.53-3.2-5.48-1.52-8.31.84-1.41 2.37-2.3 3.6-2.31 1.05 0 2.05.67 2.65.67.6 0 1.77-.67 2.92-.67 1.21 0 2.58.74 3.25 1.74-2.89 1.4-2.4 5.34.6 6.57-.66 1.55-1.61 3.1-2.26 3.77zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.17 2.37-2.09 4.2-3.74 4.25z"/>
                </svg>
              </button>
              
              <button 
                 onClick={handleSocialMock}
                 className="relative overflow-hidden bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 text-white py-3.5 rounded-2xl flex items-center justify-center gap-2 transition-all duration-300 group"
              >
                 <Chrome size={22} className="text-white group-hover:scale-110 transition-transform" />
              </button>
            </div>

            <div className="relative flex py-2 items-center mb-6">
              <div className="flex-grow border-t border-gray-800"></div>
              <span className="flex-shrink-0 mx-4 text-gray-500 text-[10px] uppercase font-bold tracking-widest">Oder mit Email</span>
              <div className="flex-grow border-t border-gray-800"></div>
            </div>

            <form onSubmit={handleAuth} className="space-y-4">
              
              <div className="group relative">
                {/* Glow Effect */}
                <div className="absolute inset-0 bg-purple-500/20 rounded-xl blur-lg opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
                <div className="relative">
                   <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                     <Mail className="h-5 w-5 text-gray-500 group-focus-within:text-purple-400 transition-colors" />
                   </div>
                   <input
                    type="email"
                    placeholder="Email Adresse"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full rounded-xl bg-white/5 border border-white/10 pl-11 pr-4 py-4 text-white placeholder-gray-500 focus:border-purple-500/50 focus:bg-[#0f0f10] focus:ring-0 transition-all outline-none"
                    required
                  />
                </div>
              </div>

              <div className="group relative">
                {/* Glow Effect */}
                <div className="absolute inset-0 bg-purple-500/20 rounded-xl blur-lg opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
                <div className="relative">
                   <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                     <Lock className="h-5 w-5 text-gray-500 group-focus-within:text-purple-400 transition-colors" />
                   </div>
                   <input
                    type="password"
                    placeholder="Passwort"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full rounded-xl bg-white/5 border border-white/10 pl-11 pr-4 py-4 text-white placeholder-gray-500 focus:border-purple-500/50 focus:bg-[#0f0f10] focus:ring-0 transition-all outline-none"
                    required
                  />
                </div>
              </div>
              
              {isLogin && (
                <div className="flex justify-end">
                  <button 
                    type="button"
                    onClick={() => { setIsResetMode(true); setError(null); setInfo(null); }}
                    className="text-xs font-medium text-gray-500 hover:text-purple-400 transition-colors"
                  >
                    Passwort vergessen?
                  </button>
                </div>
              )}

              {error && <div className="text-red-400 text-xs text-center bg-red-500/10 border border-red-500/20 p-3 rounded-xl animate-fade-in">{error}</div>}
              {info && <div className="text-green-400 text-xs text-center bg-green-500/10 border border-green-500/20 p-3 rounded-xl animate-fade-in">{info}</div>}

              <Button 
                type="submit" 
                fullWidth 
                isLoading={loading}
                className="py-4 mt-2 shadow-xl shadow-purple-500/20 hover:shadow-purple-500/40 text-lg"
              >
                {isLogin ? 'Einloggen' : 'Konto erstellen'}
              </Button>
            </form>

            <div className="text-center mt-8 pt-6 border-t border-white/5">
              <button 
                onClick={() => { setIsLogin(!isLogin); setError(null); setInfo(null); }}
                className="text-sm text-gray-400 hover:text-white transition-colors group"
              >
                {isLogin ? 'Noch kein Konto? ' : 'Bereits registriert? '}
                <span className="text-purple-400 font-bold group-hover:text-purple-300 transition-colors inline-flex items-center">
                  {isLogin ? 'Registrieren' : 'Anmelden'} <ChevronRight size={14} className="ml-0.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};