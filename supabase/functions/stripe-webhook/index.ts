
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno"

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', {
  apiVersion: '2023-10-16',
  httpClient: Stripe.createFetchHttpClient(),
})

const cryptoProvider = Stripe.createSubtleCryptoProvider()

serve(async (req) => {
  const signature = req.headers.get('stripe-signature')!
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')!
  const body = await req.text()

  let event
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      webhookSecret,
      undefined,
      cryptoProvider
    )
  } catch (err) {
    return new Response(`Webhook Error: ${err.message}`, { status: 400 })
  }

  const supabaseAdmin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  )

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object
      const userId = session.metadata?.user_id
      let plan = session.metadata?.plan

      if (plan === 'wingman') plan = 'rookie'; // Defensive mapping

      if (userId && plan) {
        await supabaseAdmin
          .from('users')
          .update({ subscription_tier: plan })
          .eq('user_id', userId)
      }
      break
    }
    case 'customer.subscription.updated': {
      const subscription = event.data.object
      const userId = subscription.metadata?.user_id
      let plan = subscription.metadata?.plan

      if (plan === 'wingman') plan = 'rookie'; // Defensive mapping

      if (userId && plan) {
        await supabaseAdmin
          .from('users')
          .update({ subscription_tier: plan })
          .eq('user_id', userId)
      }
      break
    }
    case 'customer.subscription.deleted': {
      const subscription = event.data.object
      const userId = subscription.metadata?.user_id

      if (userId) {
        await supabaseAdmin
          .from('users')
          .update({ subscription_tier: 'rookie' })
          .eq('user_id', userId)
      }
      break
    }
  }

  return new Response(JSON.stringify({ received: true }), { status: 200 })
})




