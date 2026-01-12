import React, { useState, useEffect, useRef, Suspense } from 'react';
import { supabase } from './services/supabaseClient';
import { useAuth } from './contexts/AuthContext';
import { InputStep } from './components/InputStep';
import { StyleStep } from './components/StyleStep';
import { ResultStep } from './components/ResultStep';
import { Button } from './components/Button';
import { BottomNav } from './components/BottomNav';
import { HistoryView } from './components/HistoryView';
import { WelcomeScreen } from './components/WelcomeScreen';
import { AuthScreen } from './components/AuthScreen';
import { ResetPassword } from './components/ResetPassword';
import { AppMode, ProfileContext, RizzStyle, GeneratedRizz, HistoryEntry, DB_InputType } from './types';
import { generateRizz, uploadScreenshot } from './services/geminiService';
import { historyService } from './services/historyService';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const INITIAL_CONTEXT: ProfileContext = {
  name: '',
  age: '',
  platform: 'Hinge',
  bio: '',
  interests: '',
  lastMessageReceived: ''
};

export default function App({ onMounted }: { onMounted?: () => void }) {
  // Signal Mount
  useEffect(() => {
      if (onMounted) onMounted();
  }, [onMounted]);

  // Auth Context
  const { 
    session, 
    loading: loadingSession, 
    userTier, 
    remainingCredits, 
    refreshCredits,
    signOut 
  } = useAuth();

  // Navigation State
  const [authView, setAuthView] = useState<'welcome' | 'auth' | 'app' | 'reset-password'>('welcome');
  
  // App State
  const [step, setStep] = useState<number>(0);
  const [mode, setMode] = useState<AppMode>(AppMode.OPENER);
  const [context, setContext] = useState<ProfileContext>(INITIAL_CONTEXT);
  const [selectedStyle, setSelectedStyle] = useState<RizzStyle>(RizzStyle.FUNNY);
  const [results, setResults] = useState<GeneratedRizz[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [inputType, setInputType] = useState<DB_InputType>('manual'); 
  
  // Request ID & Abort Controller Guard
  const lastRequestId = useRef(0);
  const generateAbortController = useRef<AbortController | null>(null);
  
  // Image Data State
  const [imageFile, setImageFile] = useState<File | null>(null);
  
  // Tab & History
  const [activeTab, setActiveTab] = useState<'rizz' | 'history'>('rizz');
  const [history, setHistoryState] = useState<HistoryEntry[]>([]);
  
  const setHistory = (data: HistoryEntry[]) => {
      // Deduplicate by ID
      const seen = new Set();
      const deduped = data.filter(entry => {
          if (!entry.id) return true;
          if (seen.has(entry.id)) return false;
          seen.add(entry.id);
          return true;
      });
      // Sort by created_at desc if possible
      const sorted = [...deduped].sort((a, b) => 
        new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
      );
      setHistoryState(sorted);
  };

  // UI Modals
  const [showPaywall, setShowPaywall] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Lazy Components
  const PaywallModal = React.lazy(() => import('./components/PaywallModal').then(module => ({ default: module.PaywallModal })));
  const SettingsModal = React.lazy(() => import('./components/SettingsModal').then(module => ({ default: module.SettingsModal })));

  // Derived Auth View Logic
  useEffect(() => {
    if (loadingSession) return;

    const isResetRoute = window.location.pathname === '/reset-password' || 
                         window.location.hash.includes('type=recovery');

    if (isResetRoute) {
        setAuthView('reset-password');
    } else if (session) {
        setAuthView('app');
    } else {
        setAuthView('welcome');
    }
  }, [session, loadingSession]);

  // Load history when app View is active
  useEffect(() => {
    if (authView === 'app' && session) {
      const loadHistory = async () => {
        try {
          const data = await historyService.getHistory();
          setHistory(data);
        } catch (e) { 
          console.warn("[App] History load failed", e); 
        }
      };
      loadHistory();
    }
  }, [authView, activeTab, session]); 

  const handleNext = () => {
    if (step < 2) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
  };

  const handleSaveToHistory = async () => {
    try {
      const updated = await historyService.getHistory();
      setHistory(updated);
    } catch (e) { 
      console.warn("[App] Refresh history failed", e); 
    }
  };

  const handleGenerate = async () => {
    // 1. Double-click protection
    if (isLoading) return;

    // 2. Session Guard (Task C)
    const { data: { session: currentSession } } = await supabase.auth.getSession();
    if (!currentSession) {
      console.error("[handleGenerate] No active session found");
      alert("Bitte logge dich erneut ein.");
      setAuthView('auth');
      return;
    }

    console.info(`[handleGenerate] Start request`, { 
      hasSession: !!currentSession, 
      userId: currentSession.user.id 
    });

    const requestId = crypto.randomUUID();
    lastRequestId.current++;
    const currentRequestCount = lastRequestId.current;
    const startTime = Date.now();
    
    if (generateAbortController.current) {
        generateAbortController.current.abort();
    }
    
    generateAbortController.current = new AbortController();
    const signal = generateAbortController.current.signal;

    setIsLoading(true);

    try {
      let screenshotPath: string | undefined = undefined;
      const finalInputType = imageFile ? 'screenshot' : 'manual';

      if (imageFile) {
          try {
             screenshotPath = await uploadScreenshot(currentSession.user.id, imageFile);
          } catch (uploadError) {
              console.error("Upload failed:", uploadError);
              alert("Bildupload fehlgeschlagen.");
              if (currentRequestCount === lastRequestId.current) setIsLoading(false);
              return;
          }
      }

      const result = await generateRizz(
        currentSession.user.id, 
        finalInputType, 
        context, 
        selectedStyle, 
        mode, 
        screenshotPath,
        signal,
        requestId
      );
      
      if (currentRequestCount !== lastRequestId.current) return;

      if (!result.success) {
          if (result.code === 'PAYWALL') {
              setShowPaywall(true);
              return;
          } 
          if (result.code === 'TIMEOUT') {
              alert(result.error); 
              return;
          }
          throw new Error(result.error || "Generation failed");
      } else {
          setResults(result.data);
          
          // Refresh credits after success
          await refreshCredits();
          await handleSaveToHistory();
          handleNext();
      }

    } catch (e: any) {
      if (currentRequestCount === lastRequestId.current) {
        console.error(`[handleGenerate] Failed:`, e);
        if (!e.message?.includes('PAYWALL')) {
          alert("Fehler: " + (e.message || "Unbekannter Fehler"));
        }
      }
    } finally {
      if (currentRequestCount === lastRequestId.current) {
        setIsLoading(false);
        generateAbortController.current = null;
      }
    }
  };

  const handleReset = () => {
    setResults([]);
    setContext(INITIAL_CONTEXT);
    setInputType('manual');
    setImageFile(null);
    setStep(0);
    setActiveTab('rizz');
  };

  const handleLogout = async () => {
    await signOut();
    handleReset();
    setHistory([]);
  };

  // Helper for Credit Label
  const getCreditLabel = () => {
    return userTier === 'doktor' ? 'Mitgliedschaft:' : 'Credits diese Woche:';
  };

  const getCreditValue = () => {
    return userTier === 'doktor' ? 'UNBEGRENZT' : `${remainingCredits} / 3`;
  };

  if (loadingSession) {
    return (
      <div className="h-screen bg-[#0f0f10] flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-400">Lade App...</p>
        </div>
      </div>
    );
  }

  if (authView === 'reset-password') {
      return (
          <div className="min-h-screen bg-[#0f0f10] relative overflow-hidden">
               <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
                  <div className="absolute -top-[20%] -left-[10%] w-[70%] h-[70%] bg-purple-600/20 rounded-full blur-[120px] animate-pulse-slow" />
                  <div className="absolute top-[40%] -right-[10%] w-[60%] h-[60%] bg-pink-600/10 rounded-full blur-[100px] animate-pulse-slow delay-1000" />
               </div>
               <div className="relative z-10">
                  <ResetPassword 
                    onSuccess={() => supabase.auth.signOut().then(() => setAuthView('auth'))} 
                    onCancel={() => setAuthView('welcome')} 
                  />
               </div>
          </div>
      );
  }

  if (authView === 'welcome') return <WelcomeScreen onStart={() => setAuthView('auth')} />;
  if (authView === 'auth') return <AuthScreen onAuthSuccess={() => {/* handled by context */}} />;

  const progressWidth = step === 0 ? '33%' : step === 1 ? '66%' : '100%';

  return (
    <div className="min-h-screen bg-[#0f0f10] text-white flex justify-center selection:bg-purple-500/30 font-sans">
      
      <Suspense fallback={null}>
        <PaywallModal isOpen={showPaywall} onClose={() => setShowPaywall(false)} />
      </Suspense>
      
      <Suspense fallback={null}>
        <SettingsModal 
          isOpen={showSettings} 
          onClose={() => setShowSettings(false)}
          onLogout={handleLogout}
          tier={userTier}
          creditsLabel={getCreditLabel().replace(':', '')}
          creditsValue={getCreditValue()}
        />
      </Suspense>

      <div className="w-full max-w-md flex flex-col min-h-screen relative shadow-2xl shadow-black/50 overflow-hidden bg-[#131315]">
        
        <header className="px-6 py-6 flex items-center justify-between bg-[#131315]/95 backdrop-blur-md sticky top-0 z-50">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 flex-shrink-0">
               <svg viewBox="0 0 24 24" fill="none" className="w-full h-full drop-shadow-[0_0_10px_rgba(236,72,153,0.3)]">
                 <defs>
                   <linearGradient id="logoGradient" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                     <stop stopColor="#d946ef" />
                     <stop offset="1" stopColor="#ec4899" />
                   </linearGradient>
                 </defs>
                 <path 
                   d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" 
                   fill="url(#logoGradient)" 
                 />
                 <circle cx="8.5" cy="10" r="0.85" fill="white" />
                 <circle cx="12" cy="10" r="0.85" fill="white" />
                 <circle cx="15.5" cy="10" r="0.85" fill="white" />
               </svg>
            </div>
            <div className="flex flex-col justify-center">
              <h1 className="text-2xl font-black text-white leading-none tracking-tight">DerDateDr</h1>
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-[0.2em] mt-1">DEIN AI WINGMAN</span>
            </div>
          </div>
        </header>

        {activeTab === 'rizz' ? (
          <>
            <div className="px-6 py-2 bg-[#1a1a1c] border-b border-gray-800 flex justify-between items-center text-xs">
              <span className="text-gray-400">{getCreditLabel()}</span>
              <span className={`font-bold ${remainingCredits === 0 && userTier === 'free' ? 'text-red-500' : 'text-green-400'}`}>
                {getCreditValue()}
              </span>
            </div>

            <div className="h-1 bg-gray-800 w-full">
              <div 
                className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 transition-all duration-500 ease-out" 
                style={{ width: progressWidth }}
              />
            </div>

            <main className="flex-1 p-6 overflow-y-auto pb-44 scroll-smooth">
              {step === 0 && (
                <div className="animate-fade-in">
                  <div className="mb-6">
                     <h2 className="text-2xl font-bold mb-2">
                       {mode === AppMode.OPENER ? 'Neues Match' : 'Antwort Coach'}
                     </h2>
                     <p className="text-gray-400 text-sm">
                       {mode === AppMode.OPENER 
                        ? 'Lade ein Bild hoch für den perfekten Opener.' 
                        : 'Lade den Chat hoch oder kopiere die Nachricht.'}
                     </p>
                  </div>
                  <InputStep 
                    context={context} 
                    setContext={setContext}
                    mode={mode}
                    setMode={setMode}
                    onInputTypeChange={setInputType}
                    onImageChange={(file) => setImageFile(file)}
                  />
                </div>
              )}

              {step === 1 && (
                 <StyleStep selectedStyle={selectedStyle} onSelect={setSelectedStyle} />
              )}

              {step === 2 && (
                 <ResultStep results={results} onReset={() => { setStep(1); setResults([]); }} />
              )}
            </main>

            <div className="absolute bottom-[80px] left-0 right-0 px-6 py-4 bg-gradient-to-t from-[#131315] via-[#131315]/90 to-transparent z-40 pointer-events-none">
              <div className="flex gap-4 pointer-events-auto">
                {step > 0 && step < 2 && (
                  <Button variant="secondary" onClick={handleBack} className="shrink-0">
                    <ChevronLeft size={20} className="mr-1 inline-block" /> Zurück
                  </Button>
                )}
                
                {step === 0 && (
                  <Button 
                    fullWidth 
                    onClick={handleNext}
                    disabled={mode === AppMode.REPLY ? (!imageFile && !context.lastMessageReceived) : !imageFile}
                  >
                    Weiter <ChevronRight size={20} className="ml-2" />
                  </Button>
                )}

                {step === 1 && (
                  <Button 
                    fullWidth 
                    type="button"
                    onClick={handleGenerate} 
                    isLoading={isLoading}
                  >
                    Rizz generieren ✨
                  </Button>
                )}
              </div>
            </div>
          </>
        ) : (
          <main className="flex-1 p-6 overflow-y-auto pb-32">
             <HistoryView history={history} onClear={() => {}} />
          </main>
        )}

        <BottomNav 
          activeTab={activeTab} 
          onTabChange={setActiveTab} 
          onNewRizz={handleReset} 
          onOpenSettings={() => setShowSettings(true)}
        />
      </div>
    </div>
  );
}
