
import { supabase } from './supabaseClient';
import { HistoryEntry, ProfileContext, GeneratedRizz, RizzStyle, AppMode, DB_VibeType, DB_InputType } from '../types';

// Helper to map Frontend Enums to Database Enums
// These must match the postgres enum types if they exist, or the text constraints
const mapStyleToDBExact = (style: RizzStyle): string => {
    switch (style) {
        case RizzStyle.FUNNY: return 'verspielt';
        case RizzStyle.CHARMING: return 'charmant';
        case RizzStyle.DIRECT: return 'direkt';
        case RizzStyle.DEEP: return 'intellektuell';
        case RizzStyle.TOXIC: return 'push_pull';
        default: return 'verspielt';
    }
}

const mapAppModeToDB = (mode: AppMode): string => {
  return mode === AppMode.REPLY ? 'reply' : 'opener';
};

export const historyService = {
  
  async getHistory(): Promise<HistoryEntry[]> {
    if (!supabase) return [];

    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) return [];

      const { data, error } = await supabase
        .from('requests')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      // Map DB response to HistoryEntry with Crash-Proof Normalization
      return (data || []).map((row: any) => {
        
        // 1. Normalize Generated Responses
        let normalizedResponses: GeneratedRizz[] = [];
        const rawRes = row.generated_responses;

        if (Array.isArray(rawRes)) {
            normalizedResponses = rawRes;
        } else if (rawRes && typeof rawRes === 'object') {
            if (Array.isArray(rawRes.results)) {
                normalizedResponses = rawRes.results;
            } else if (Array.isArray(rawRes.options)) {
                normalizedResponses = rawRes.options;
            }
        }
        
        // 2. Normalize Profile Data
        const rawProfile = row.profile_data || {};
        const normalizedProfile: ProfileContext = {
            name: rawProfile.name || rawProfile.Name || '',
            age: rawProfile.age || rawProfile.Alter || '',
            platform: rawProfile.platform || rawProfile.Plattform || 'Tinder',
            bio: rawProfile.bio || rawProfile.Bio || '',
            interests: rawProfile.interests || rawProfile.Interessen || '',
            lastMessageReceived: rawProfile.lastMessageReceived || rawProfile.letzte_nachricht || ''
        };

        return {
            id: row.request_id,
            user_id: row.user_id,
            timestamp: row.created_at,
            profile_data: normalizedProfile,
            generated_responses: normalizedResponses,
            selected_vibe: row.selected_style,
            app_mode: row.mode === 'opener' ? 'new_match' : 'reply',
            input_type: row.input_type
        };
      });

    } catch (err) {
      console.error("Supabase fetch failed", JSON.stringify(err));
      return [];
    }
  },

  async addEntry(
    context: ProfileContext, 
    results: GeneratedRizz[], 
    style: RizzStyle, 
    mode: AppMode,
    inputType: 'screenshot' | 'manual' = 'manual'
  ): Promise<void> {
    if (!supabase) return;

    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) return;
      const userId = session.session.user.id;

      const dbStyle = mapStyleToDBExact(style);
      const dbMode = mapAppModeToDB(mode);

      // INSERT matches exactly the 'requests' table columns
      const { error } = await supabase
        .from('requests')
        .insert({
          user_id: userId,
          input_type: inputType,
          mode: dbMode, 
          selected_style: dbStyle, 
          profile_data: context, // Stores the English ProfileContext object
          generated_responses: results, // Stores the array of results including riskScore
          credits_used: 1
        });

      if (error) throw error;

    } catch (err) {
      console.error("Supabase insert failed", JSON.stringify(err));
    }
  }
};
