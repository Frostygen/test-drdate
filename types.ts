
export enum AppMode {
  OPENER = 'OPENER',
  REPLY = 'REPLY'
}

export enum RizzStyle {
  CHARMING = 'CHARMING',
  FUNNY = 'FUNNY',
  DIRECT = 'DIRECT',
  DEEP = 'DEEP',
  TOXIC = 'TOXIC'
}

// ------------------------------------------------------------------
// APP & DATABASE TYPES (Internal & Storage)
// ------------------------------------------------------------------

// Database Enums (mapped to SQL types)
export type DB_SubscriptionTier = 'rookie' | 'doktor';
export type DB_VibeType = 'playful' | 'charming' | 'direct' | 'intellectual' | 'pushpull';
export type DB_InputType = 'screenshot' | 'manual';
export type DB_AppMode = 'new_match' | 'reply';

// The Context used inside the App and stored in 'profile_data' column (JSONB)
export interface ProfileContext {
  name: string;
  age: string;
  platform: string;
  bio: string;
  interests: string;
  lastMessageReceived?: string;
}

// The Result stored in 'generated_responses' column (JSONB)
export interface GeneratedRizz {
  text: string;
  explanation: string;
  riskScore: number;
}

// Maps to 'requests' table rows
export interface HistoryEntry {
  id: string; // request_id
  user_id: string;
  timestamp: string; // created_at
  profile_data: ProfileContext;
  generated_responses: GeneratedRizz[];
  selected_vibe: DB_VibeType;
  app_mode: DB_AppMode;
  input_type: DB_InputType;
}

// Maps to 'users' table
export interface DBUser {
  user_id: string;
  email: string;
  subscription_tier: DB_SubscriptionTier;
  daily_credits_used: number;
  total_requests: number;
}

// ------------------------------------------------------------------
// API TYPES (External Backend / N8n)
// ------------------------------------------------------------------

// What we send TO the backend (German keys for LLM context)
export interface API_RizzRequest {
  user_id: string;
  mode: 'reply' | 'opener';
  input_type: string;
  screenshot_url: string;
  image?: string; // Base64 string of the image (compressed)
  mimeType?: string; // e.g. "image/jpeg"
  selected_style: string; // e.g. "charmant"
  profile_data: {
    Name: string;
    Alter: string;
    Plattform: string;
    Bio: string;
    Interessen: string;
    letzte_nachricht: string;
  };
}

// What we receive FROM the backend
export interface API_RizzResponseItem {
  text: string;
  explanation: string;
  riskScore: number;
}

// N8n might return an object with an 'options' array or just the array
export interface API_N8nResponse {
  options?: API_RizzResponseItem[];
  [key: string]: any;
}
