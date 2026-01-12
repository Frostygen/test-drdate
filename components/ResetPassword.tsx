import React, { useState, useEffect } from 'react';
import { supabase } from '../services/supabaseClient';
import { Button } from './Button';
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';

interface ResetPasswordProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export const ResetPassword: React.FC<ResetPasswordProps> = ({ onSuccess, onCancel }) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [verifying, setVerifying] = useState(true);

  // Simplified: The session should already be established by index.tsx bootstrap logic
  useEffect(() => {
    const checkSession = async () => {
      setVerifying(true);
      setError(null);

      const { data: { session } } = await supabase.auth.getSession();

      if (session) {
          setVerifying(false);
        } else {
          // If no session found after bootstrap, the link is likely invalid/expired
          // or opened in a context where localStorage wasn't available immediately
          setError("Der Link ist ungültig oder abgelaufen. Bitte fordere einen neuen an.");
        setVerifying(false);
      }
    };

    checkSession();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwörter stimmen nicht überein.");
      return;
    }
    if (password.length < 6) {
      setError("Passwort muss mindestens 6 Zeichen lang sein.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.updateUser({ password: password });
      if (error) throw error;
      setSuccess(true);
      
      // Auto-Logout and Redirect
      setTimeout(async () => {
          await supabase.auth.signOut();
          onSuccess(); // Redirects to Login/Auth
      }, 3000); 
      
    } catch (err: any) {
      setError(err.message || "Fehler beim Speichern des Passworts.");
      setLoading(false);
    }
  };

  if (verifying) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-white">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500 mb-4"></div>
        <p className="text-gray-400">Verifiziere Link...</p>
      </div>
    );
  }

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-white px-6 text-center animate-fade-in">
        <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 size={32} className="text-green-500" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Passwort geändert!</h2>
        <p className="text-gray-400 mb-6">Du wirst in Kürze zum Login weitergeleitet.</p>
        <Button onClick={onSuccess} fullWidth>Zum Login</Button>
      </div>
    );
  }

  // Error State (No Session)
  if (error && !loading && !success) {
       return (
        <div className="flex flex-col items-center justify-center min-h-screen p-6 animate-fade-in text-white">
            <div className="w-full max-w-sm text-center">
                 <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-6 mx-auto">
                    <AlertCircle size={32} className="text-red-500" />
                 </div>
                 <h2 className="text-xl font-bold mb-2">Link abgelaufen</h2>
                 <p className="text-gray-400 mb-6">{error}</p>
                 <Button onClick={onCancel} fullWidth variant="secondary">Zurück zur Startseite</Button>
            </div>
        </div>
       )
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 animate-fade-in text-white">
       <div className="w-full max-w-sm">
         <div className="text-center mb-8">
            <h2 className="text-2xl font-bold mb-2">Neues Passwort</h2>
            <p className="text-gray-400 text-sm">Bitte wähle ein sicheres neues Passwort.</p>
         </div>

         <form onSubmit={handleSubmit} className="space-y-4">
           {/* Password */}
           <div className="group relative">
             <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
               <Lock className="h-5 w-5 text-gray-500 group-focus-within:text-purple-400 transition-colors" />
             </div>
             <input
               type={showPassword ? "text" : "password"}
               placeholder="Neues Passwort"
               value={password}
               onChange={(e) => setPassword(e.target.value)}
               className="block w-full rounded-xl bg-white/5 border border-white/10 pl-11 pr-12 py-4 text-white placeholder-gray-500 focus:border-purple-500/50 focus:bg-white/10 focus:ring-0 transition-all outline-none"
               required
             />
             <button
               type="button"
               onClick={() => setShowPassword(!showPassword)}
               className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-500 hover:text-white transition-colors"
             >
               {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
             </button>
           </div>

           {/* Confirm Password */}
           <div className="group relative">
             <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
               <Lock className="h-5 w-5 text-gray-500 group-focus-within:text-purple-400 transition-colors" />
             </div>
             <input
               type={showPassword ? "text" : "password"}
               placeholder="Passwort bestätigen"
               value={confirmPassword}
               onChange={(e) => setConfirmPassword(e.target.value)}
               className="block w-full rounded-xl bg-white/5 border border-white/10 pl-11 pr-4 py-4 text-white placeholder-gray-500 focus:border-purple-500/50 focus:bg-white/10 focus:ring-0 transition-all outline-none"
               required
             />
           </div>

           {error && (
             <div className="flex items-center gap-2 bg-red-500/10 text-red-400 p-3 rounded-lg text-sm">
               <AlertCircle size={16} className="shrink-0" />
               <p>{error}</p>
             </div>
           )}

           <Button type="submit" fullWidth isLoading={loading} className="py-4 shadow-lg shadow-purple-500/20">
             Passwort speichern
           </Button>
           
           {!success && (
               <button 
                 type="button"
                 onClick={onCancel}
                 className="w-full text-center text-sm text-gray-500 hover:text-gray-300 mt-4"
               >
                 Abbrechen
               </button>
           )}
         </form>
       </div>
    </div>
  );
};
