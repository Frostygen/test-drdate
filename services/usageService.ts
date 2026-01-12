
import { supabase } from './supabaseClient';
import { DB_SubscriptionTier } from '../types';

export const MAX_WEEKLY_FREE_GENERATIONS = 3;

function startOfWeekUTC(d = new Date()) {
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = date.getUTCDay(); 
  const diffToMonday = (day + 6) % 7;
  date.setUTCDate(date.getUTCDate() - diffToMonday);
  return date;
}

function isoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

export const checkUsageLimit = async (userId: string): Promise<{ allowed: boolean; count: number; tier: string }> => {
  if (!supabase) return { allowed: true, count: 0, tier: 'free' };

  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('daily_credits_used, subscription_tier, last_credit_reset')
      .eq('user_id', userId)
      .single();

    if (error) throw error;
    if (!user) return { allowed: false, count: MAX_WEEKLY_FREE_GENERATIONS, tier: 'free' };

    let used = user.daily_credits_used || 0;
    const tier = user.subscription_tier as DB_SubscriptionTier;
    
    // Optimistic Reset Check: If the DB hasn't been reset for the current week yet,
    // the UI should already show 0 usage for a better user experience.
    const currentWeekStart = isoDate(startOfWeekUTC());
    const dbResetDate = user.last_credit_reset ? user.last_credit_reset.toString().slice(0, 10) : "";
    
    if (dbResetDate && dbResetDate !== currentWeekStart) {
        used = 0;
    }

    const limit = tier === 'doktor' ? 999999 : MAX_WEEKLY_FREE_GENERATIONS;

    return { 
      allowed: used < limit, 
      count: used, 
      tier: tier 
    };

  } catch (err) {
    console.error('Usage check failed:', err);
    return { allowed: false, count: MAX_WEEKLY_FREE_GENERATIONS, tier: 'free' };
  }
};
