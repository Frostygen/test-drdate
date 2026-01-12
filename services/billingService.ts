
import { supabase } from './supabaseClient';

export type SubscriptionPlan = 'doktor';

/**
 * Initiates a Stripe Checkout session by calling the Supabase Edge Function.
 */
export const startCheckout = async (plan: SubscriptionPlan) => {
  // Guard: Ensure session exists before invoking
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    throw new Error('Bitte logge dich erneut ein, um fortzufahren.');
  }

  try {
    const { data, error } = await supabase.functions.invoke('create-checkout-session', {
      body: { plan },
    });

    if (error) throw error;
    
    if (data?.url) {
      window.location.assign(data.url);
    } else if (data?.error) {
      throw new Error(data.error);
    } else {
      throw new Error('Keine Checkout-URL erhalten');
    }
  } catch (err: any) {
    console.error('Checkout error:', err);
    throw err; // Re-throw to be handled by the UI
  }
};
