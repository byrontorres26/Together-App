import { createClient } from '@supabase/supabase-js'

type ExpoTicket = {
  status: 'ok' | 'error'
  details?: { error?: string }
  message?: string
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })

// Supabase inyecta la llave de servicio como variable legacy o como JSON de llaves nuevas.
function serviceRoleKey(): string | undefined {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (legacy) return legacy

  const keys = Deno.env.get('SUPABASE_SECRET_KEYS')
  return keys ? JSON.parse(keys)['default'] : undefined
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })

  const jwt = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!jwt) return json({ ok: false, reason: 'no_auth' }, 401)

  const url = Deno.env.get('SUPABASE_URL')
  const key = serviceRoleKey()
  if (!url || !key) return json({ ok: false, reason: 'config' }, 500)

  const admin = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // Valida el token de quien llama.
  const { data: { user }, error: authError } = await admin.auth.getUser(jwt)
  if (authError || !user) return json({ ok: false, reason: 'no_auth' }, 401)

  // 1. Pareja: en pairing_codes cada uno guarda el id del otro.
  const { data: pairing, error: pairingError } = await admin
    .from('pairing_codes')
    .select('user_id, partner_id')
    .or(`user_id.eq.${user.id},partner_id.eq.${user.id}`)
    .not('partner_id', 'is', null)
    .limit(1)
    .maybeSingle()

  if (pairingError) {
    return json({ ok: false, reason: 'error', detail: pairingError.message }, 500)
  }
  if (!pairing) return json({ ok: false, reason: 'sin_pareja' })

  const partnerId = pairing.user_id === user.id ? pairing.partner_id : pairing.user_id
  if (!partnerId) return json({ ok: false, reason: 'sin_pareja' })

  // 2. Preferencia de la pareja (sin fila = activada).
  const { data: prefs } = await admin
    .from('notification_prefs')
    .select('notify_thinking')
    .eq('user_id', partnerId)
    .maybeSingle()

  if (prefs?.notify_thinking === false) {
    return json({ ok: false, reason: 'desactivadas' })
  }

  // 3. Máximo 1 push por minuto por usuario.
  const { data: log } = await admin
    .from('push_log')
    .select('last_sent_at')
    .eq('user_id', user.id)
    .maybeSingle()

  if (log && Date.now() - new Date(log.last_sent_at).getTime() < 60_000) {
    return json({ ok: false, reason: 'espera' })
  }

  // 4. Tokens de los teléfonos de la pareja.
  const { data: tokens, error: tokensError } = await admin
    .from('push_tokens')
    .select('expo_push_token')
    .eq('user_id', partnerId)

  if (tokensError) {
    return json({ ok: false, reason: 'error', detail: tokensError.message }, 500)
  }
  if (!tokens?.length) return json({ ok: false, reason: 'sin_tokens' })

  const name =
    user.user_metadata?.name ??
    user.user_metadata?.full_name ??
    user.email?.split('@')[0] ??
    'Tu pareja'

  const messages = tokens.map((t) => ({
    to: t.expo_push_token,
    title: 'Together',
    body: `${name} está pensando en ti`,
    sound: 'default',
    channelId: 'default',
  }))

  // 5. Expo Push Service: se manda un mensaje por cada teléfono.
  const res = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(messages),
  })

  const payload = await res.json()

  if (!res.ok) {
    return json({ ok: false, reason: 'expo', detail: payload?.errors ?? payload }, 502)
  }

  const tickets: ExpoTicket[] = Array.isArray(payload.data)
    ? payload.data
    : payload.data
      ? [payload.data]
      : []

  // Borra tokens de teléfonos donde ya desinstalaron la app.
  const dead: string[] = []
  tickets.forEach((ticket, i) => {
    if (ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered') {
      dead.push(messages[i].to)
    }
  })

  if (dead.length) {
    await admin.from('push_tokens').delete().in('expo_push_token', dead)
  }

  const sent = tickets.filter((t) => t.status === 'ok').length

  // Solo guarda el log cuando de verdad se envió algo.
  if (sent > 0) {
    await admin.from('push_log').upsert({
      user_id: user.id,
      last_sent_at: new Date().toISOString(),
    })
  }

  const firstError = tickets.find((t) => t.status === 'error')?.message

  return json({
    ok: sent > 0,
    sent,
    reason: sent > 0 ? undefined : 'expo',
    detail: firstError,
  })
})
