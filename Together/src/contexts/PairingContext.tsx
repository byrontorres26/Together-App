import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  getCoupleInfo,
  getOrCreatePairingCode,
  linkPartner as linkPartnerRequest,
  subscribeToPairing,
  unlinkPartner as unlinkPartnerRequest,
  updateCoupleSettings,
} from '../lib/pairing'
import type { CoupleInfo, PairingInfo } from '../lib/pairing'
import { useAuth } from './AuthContext'

type PairingContextType = {
  code: string
  partnerId: string | null
  partnerName: string
  pairedAt: string | null
  anniversary: string | null
  nextMeet: string | null
  myZone: string
  partnerZone: string
  loading: boolean
  linking: boolean
  unlinking: boolean
  saving: boolean
  error: string | null
  linkPartner: (code: string) => Promise<void>
  unlinkPartner: () => Promise<void>
  setAnniversary: (dateKey: string) => Promise<void>
  setNextMeet: (dateKey: string) => Promise<void>
  setMyZone: (zone: string) => Promise<void>
  refresh: () => Promise<void>
}

const PairingContext = createContext<PairingContextType | null>(null)

const deviceZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Tegucigalpa'
  } catch {
    return 'America/Tegucigalpa'
  }
}

export const PairingProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth()
  const userId = user?.id ?? null

  const [code, setCode] = useState('')
  const [partnerId, setPartnerId] = useState<string | null>(null)
  const [partnerName, setPartnerName] = useState('')
  const [pairedAt, setPairedAt] = useState<string | null>(null)
  const [anniversary, setAnniversaryState] = useState<string | null>(null)
  const [nextMeet, setNextMeetState] = useState<string | null>(null)
  const [myZone, setMyZoneState] = useState(deviceZone)
  const [partnerZone, setPartnerZone] = useState(deviceZone)
  const [loading, setLoading] = useState(true)
  const [linking, setLinking] = useState(false)
  const [unlinking, setUnlinking] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const applyPairing = useCallback((pairing: PairingInfo) => {
    setCode(pairing.code)
    setPartnerId(pairing.partner_id)
    setPairedAt(pairing.paired_at)
  }, [])

  const applyCoupleInfo = useCallback((info: CoupleInfo | null) => {
    const fallbackZone = deviceZone()

    if (!info) {
      setPartnerName('')
      setAnniversaryState(null)
      setNextMeetState(null)
      setMyZoneState(fallbackZone)
      setPartnerZone(fallbackZone)
      return
    }

    const mine = info.my_timezone || fallbackZone
    setPartnerName(info.partner_name ?? '')
    setAnniversaryState(info.anniversary)
    setNextMeetState(info.next_meet)
    setMyZoneState(mine)
    setPartnerZone(info.partner_timezone || mine)
  }, [])

  const loadCoupleInfo = useCallback(async () => {
    const info = await getCoupleInfo()
    applyCoupleInfo(info)

    // Primer inicio de sesión: guarda la zona del teléfono como zona propia.
    if (info && !info.my_timezone) {
      const zone = deviceZone()
      await updateCoupleSettings({ timezone: zone })
      setMyZoneState(zone)
    }
  }, [applyCoupleInfo])

  const resetPairing = useCallback((isLoading: boolean) => {
    setCode('')
    setPartnerId(null)
    setPairedAt(null)
    setError(null)
    applyCoupleInfo(null)
    setLoading(isLoading)
  }, [applyCoupleInfo])

  const refresh = useCallback(async () => {
    if (!userId) {
      setCode('')
      setPartnerId(null)
      applyCoupleInfo(null)
      setError(null)
      return
    }

    const pairing = await getOrCreatePairingCode()
    applyPairing(pairing)
    await loadCoupleInfo()
    setError(null)
  }, [applyCoupleInfo, applyPairing, loadCoupleInfo, userId])

  useEffect(() => {
    let active = true
    let unsubscribe: (() => void) | null = null

    if (!userId) {
      // El usuario cambió: limpia la pareja anterior antes de seguir.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      resetPairing(false)
      return
    }

    resetPairing(true)

    const setup = async () => {
      try {
        unsubscribe = subscribeToPairing(userId, (row) => {
          if (!active) return

          if (row.code) setCode(row.code)
          setPartnerId(row.partner_id)
          setPairedAt(row.paired_at)
          loadCoupleInfo().catch(() => {})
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
  }, [loadCoupleInfo, refresh, resetPairing, userId])

  const linkPartner = useCallback(async (partnerCode: string) => {
    setLinking(true)

    try {
      const partner = await linkPartnerRequest(partnerCode)

      setPartnerId(partner.partner_id)
      setPartnerName(partner.partner_name)
      setPairedAt(new Date().toISOString())
      await loadCoupleInfo()
    } finally {
      setLinking(false)
    }
  }, [loadCoupleInfo])

  const unlinkPartner = useCallback(async () => {
    setUnlinking(true)

    try {
      const newCode = await unlinkPartnerRequest()

      setCode(newCode)
      setPartnerId(null)
      setPairedAt(null)
      applyCoupleInfo(null)
    } finally {
      setUnlinking(false)
    }
  }, [applyCoupleInfo])

  const saveSettings = useCallback(
    async (settings: { anniversary?: string; nextMeet?: string; timezone?: string }) => {
      setSaving(true)

      try {
        await updateCoupleSettings(settings)

        if (settings.anniversary) setAnniversaryState(settings.anniversary)
        if (settings.nextMeet) setNextMeetState(settings.nextMeet)
        if (settings.timezone) setMyZoneState(settings.timezone)
      } finally {
        setSaving(false)
      }
    },
    [],
  )

  const setAnniversary = useCallback(
    (dateKey: string) => saveSettings({ anniversary: dateKey }),
    [saveSettings],
  )

  const setNextMeet = useCallback(
    (dateKey: string) => saveSettings({ nextMeet: dateKey }),
    [saveSettings],
  )

  const setMyZone = useCallback(
    (zone: string) => saveSettings({ timezone: zone }),
    [saveSettings],
  )

  return (
    <PairingContext.Provider
      value={{
        code,
        partnerId,
        partnerName,
        pairedAt,
        anniversary,
        nextMeet,
        myZone,
        partnerZone,
        loading,
        linking,
        unlinking,
        saving,
        error,
        linkPartner,
        unlinkPartner,
        setAnniversary,
        setNextMeet,
        setMyZone,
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
