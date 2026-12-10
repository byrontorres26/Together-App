import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  getOrCreatePairingCode,
  linkPartner as linkPartnerRequest,
  subscribeToPairing,
  unlinkPartner as unlinkPartnerRequest,
} from '../lib/pairing'
import type { PairingInfo } from '../lib/pairing'
import { useAuth } from './AuthContext'

type PairingContextType = {
  code: string
  partnerId: string | null
  pairedAt: string | null
  loading: boolean
  linking: boolean
  unlinking: boolean
  error: string | null
  linkPartner: (code: string) => Promise<void>
  unlinkPartner: () => Promise<void>
  refresh: () => Promise<void>
}

const PairingContext = createContext<PairingContextType | null>(null)

export const PairingProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth()
  const userId = user?.id ?? null

  const [code, setCode] = useState('')
  const [partnerId, setPartnerId] = useState<string | null>(null)
  const [pairedAt, setPairedAt] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [linking, setLinking] = useState(false)
  const [unlinking, setUnlinking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const applyPairing = useCallback((pairing: PairingInfo) => {
    setCode(pairing.code)
    setPartnerId(pairing.partner_id)
    setPairedAt(pairing.paired_at)
  }, [])

  const refresh = useCallback(async () => {
    if (!userId) {
      setCode('')
      setPartnerId(null)
      setPairedAt(null)
      setError(null)
      return
    }

    const pairing = await getOrCreatePairingCode()
    applyPairing(pairing)
    setError(null)
  }, [applyPairing, userId])

  useEffect(() => {
    let active = true
    let unsubscribe: (() => void) | null = null

    if (!userId) {
      setCode('')
      setPartnerId(null)
      setPairedAt(null)
      setError(null)
      setLoading(false)
      return
    }

    setCode('')
    setPartnerId(null)
    setPairedAt(null)
    setError(null)
    setLoading(true)

    const setup = async () => {
      try {
        unsubscribe = subscribeToPairing(userId, (row) => {
          if (!active) return

          if (row.code) setCode(row.code)
          setPartnerId(row.partner_id)
          setPairedAt(row.paired_at)
        })

        await refresh()
      } catch {
        if (active) {
          setError('No se pudo cargar tu código. Intenta de nuevo.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    setup()

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [refresh, userId])

  const linkPartner = useCallback(async (partnerCode: string) => {
    setLinking(true)

    try {
      const partner = await linkPartnerRequest(partnerCode)

      setPartnerId(partner.partner_id)
      setPairedAt(new Date().toISOString())
    } finally {
      setLinking(false)
    }
  }, [])

  const unlinkPartner = useCallback(async () => {
    setUnlinking(true)

    try {
      const newCode = await unlinkPartnerRequest()

      setCode(newCode)
      setPartnerId(null)
      setPairedAt(null)
    } finally {
      setUnlinking(false)
    }
  }, [])

  return (
    <PairingContext.Provider
      value={{
        code,
        partnerId,
        pairedAt,
        loading,
        linking,
        unlinking,
        error,
        linkPartner,
        unlinkPartner,
        refresh,
      }}
    >
      {children}
    </PairingContext.Provider>
  )
}

export const usePairing = () => {
  const context = useContext(PairingContext)

  if (!context) throw new Error('usePairing debe usarse dentro de PairingProvider')

  return context
}
