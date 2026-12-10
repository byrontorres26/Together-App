import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from './supabase'

export type PairingInfo = {
  code: string
  partner_id: string | null
  paired_at: string | null
}

export type PartnerInfo = {
  partner_id: string
  partner_name: string
}

export type PairingRow = {
  code: string | null
  partner_id: string | null
  paired_at: string | null
}

export const getOrCreatePairingCode = async (): Promise<PairingInfo> => {
  const { data, error } = await supabase.rpc('get_or_create_pairing_code')

  if (error) throw error

  const row = Array.isArray(data) ? data[0] : data

  if (!row) throw new Error('No se pudo obtener el código')

  return row as PairingInfo
}

export const linkPartner = async (code: string): Promise<PartnerInfo> => {
  const { data, error } = await supabase.rpc('link_partner', { p_code: code })

  if (error) throw error

  const row = Array.isArray(data) ? data[0] : data

  if (!row) throw new Error('No se pudo vincular la pareja')

  return row as PartnerInfo
}

export const unlinkPartner = async (): Promise<string> => {
  const { data, error } = await supabase.rpc('unlink_partner')

  if (error) throw error

  const row = Array.isArray(data) ? data[0] : data

  if (!row?.code) throw new Error('No se pudo desvincular la pareja')

  return row.code as string
}

export const subscribeToPairing = (
  userId: string,
  onChange: (row: PairingRow) => void,
): (() => void) => {
  const channel: RealtimeChannel = supabase
    .channel(`pairing-${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'pairing_codes',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        const row = payload.new as {
          code?: string | null
          partner_id?: string | null
          paired_at?: string | null
        }

        onChange({
          code: row.code ?? null,
          partner_id: row.partner_id ?? null,
          paired_at: row.paired_at ?? null,
        })
      },
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}
