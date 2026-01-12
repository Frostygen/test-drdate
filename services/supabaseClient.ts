import { createClient } from '@supabase/supabase-js';

// Supabase Credentials provided by user
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://unfwicanfjbgyyqdlmvd.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVuZndpY2FuZmpiZ3l5cWRsbXZkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5ODUzNzEsImV4cCI6MjA4MTU2MTM3MX0.ZhyNunFgLH_9sbxanoTjzp-GdhqDOt39XauN3GoC1ds';

// Singleton Client with robust options
export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: 'derdatedr-auth-token',
    storage: window.localStorage
  }
});

/* 
  SQL SCHEMA (Reference):
  The app expects tables: 'users', 'requests' and RPC functions 'check_user_credits', 'increment_user_usage'.
*/
