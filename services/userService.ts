
import { supabase } from './supabaseClient';

/**
 * Ensures the user exists in the public 'users' table after authentication.
 * NOTE: The actual insertion is now handled by a Supabase Trigger (handle_new_user)
 * on the server side. This function just verifies access.
 */
export const syncUser = async (userId: string, email: string): Promise<boolean> => {
  if (!supabase) return false;

  try {
    // We simply wait/check if the user is available.
    // The Database Trigger 'on_auth_user_created' handles the INSERT.
    
    // Simple Retry Logic in case Trigger is milliseconds slow
    let retries = 3;
    while (retries > 0) {
      const { data, error } = await supabase
        .from('users')
        .select('user_id')
        .eq('user_id', userId)
        .single();

      if (data) {
        return true;
      }

      // If not found yet, wait 500ms and try again
      await new Promise(r => setTimeout(r, 500));
      retries--;
    }

    console.warn("User record not found after retries. Trigger might have failed.");
    return false;

  } catch (err) {
    console.error("User check failed:", err);
    return false;
  }
};
