import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { supabase } from './services/supabaseClient';
import { AuthProvider } from './contexts/AuthContext';

// --- WATCHDOG SETUP ---
const BOOT_TIMEOUT_MS = 10000;
let bootWatchdog: ReturnType<typeof setTimeout> | undefined;

const logBootError = (code: string, details?: any) => {
    console.error(`[BootError] ${code}`, details);
    try {
        const logs = JSON.parse(localStorage.getItem('bootlog') || '[]');
        logs.unshift({ time: new Date().toISOString(), code, details: String(details) });
        localStorage.setItem('bootlog', JSON.stringify(logs.slice(0, 10)));
    } catch { /* ignore */ }
};

const renderBootError = (message: string, code: string) => {
    if (bootWatchdog) clearTimeout(bootWatchdog);
    const rootEl = document.getElementById('root');
    if (!rootEl) return;
    rootEl.innerHTML = `
        <div style="height:100vh;background:#0f0f10;color:white;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:sans-serif;padding:20px;text-align:center;">
            <h2 style="margin-bottom:10px;">Fehler beim Laden</h2>
            <p style="color:#9ca3af;margin-bottom:20px;">${message}</p>
            <div style="font-size:10px;color:#4b5563;margin-bottom:20px;font-family:monospace;">CODE: ${code}</div>
            <button onclick="window.location.reload()" style="background:#7c3aed;color:white;border:none;padding:12px 24px;border-radius:8px;font-weight:bold;cursor:pointer;">
                Neu laden
            </button>
        </div>
    `;
};

bootWatchdog = setTimeout(() => {
    logBootError("ERR_BOOT_TIMEOUT");
    renderBootError("Die App hat zu lange zum Laden gebraucht.", "ERR_BOOT_TIMEOUT");
}, BOOT_TIMEOUT_MS);

window.onerror = (msg, source, lineno, colno, error) => {
    logBootError("ERR_RUNTIME_GLOBAL", { msg, source, lineno });
};
window.onunhandledrejection = (event) => {
    logBootError("ERR_PROMISE_REJECTION", event.reason);
};

const rootElement = document.getElementById('root');
if (!rootElement) {
  logBootError("ERR_NO_ROOT");
  throw new Error("Could not find root element");
}

const init = async () => {
    try {
        // Handle Password Reset Tokens before Rendering
        if (window.location.hash && window.location.hash.includes('type=recovery')) {
            const hash = window.location.hash.substring(1); 
            const params = new URLSearchParams(hash);
            const accessToken = params.get('access_token');
            const refreshToken = params.get('refresh_token');

            if (accessToken && refreshToken) {
                try {
                    await Promise.race([
                        supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken }),
                        new Promise((_, reject) => setTimeout(() => reject(new Error("Auth Timeout")), 5000))
                    ]);
                    window.history.replaceState({}, document.title, window.location.pathname);
                } catch (e) {
                    logBootError("ERR_AUTH_RECOVERY_FAIL", e);
                }
            }
        }

        const root = ReactDOM.createRoot(rootElement);
        root.render(
          <React.StrictMode>
            <AuthProvider>
                <App onMounted={() => {
                    if (bootWatchdog) clearTimeout(bootWatchdog);
                    console.log("[Bootstrap] App Mounted Successfully");
                }} />
            </AuthProvider>
          </React.StrictMode>
        );
    } catch (err) {
        logBootError("ERR_INIT_CRITICAL", err);
        renderBootError("Kritischer Fehler beim Starten.", "ERR_INIT_CRITICAL");
    }
};

init();
