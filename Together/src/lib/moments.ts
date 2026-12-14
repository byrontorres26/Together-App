import { File } from 'expo-file-system'
import { supabase } from './supabase'

export type Moment = {
  userId: string
  path: string
  takenAt: Date
  expiresAt: Date
  url: string
}

type MomentRow = {
  user_id: string
  storage_path: string
  taken_at: string
  expires_at: string
}

const BUCKET = 'moments'
const DAY_MS = 24 * 60 * 60 * 1000
const SIGNED_URL_SECONDS = 60 * 60

const signPath = async (path: string): Promise<string | null> => {
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, SIGNED_URL_SECONDS)
  return data?.signedUrl ?? null
}

const toMoment = async (row: MomentRow): Promise<Moment | null> => {
  const url = await signPath(row.storage_path)
  if (!url) return null

  return {
    userId: row.user_id,
    path: row.storage_path,
    takenAt: new Date(row.taken_at),
    expiresAt: new Date(row.expires_at),
    url,
  }
}

const loadMoment = async (userId: string): Promise<Moment | null> => {
  const { data, error } = await supabase
    .from('moments')
    .select('user_id, storage_path, taken_at, expires_at')
    .eq('user_id', userId)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle()

  if (error || !data) return null

  return toMoment(data as MomentRow)
}

export const getMyMoment = async (): Promise<Moment | null> => {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return null
  return loadMoment(session.user.id)
}

export const getPartnerMoment = async (partnerId: string): Promise<Moment | null> =>
  loadMoment(partnerId)

export const uploadMoment = async (localUri: string): Promise<Moment> => {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('No hay sesión')

  const userId = session.user.id
  const path = `${userId}/${Date.now()}.jpg`
  const bytes = await new File(localUri).arrayBuffer()

  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, bytes, {
    contentType: 'image/jpeg',
  })

  if (uploadError) throw uploadError

  const { data: previous } = await supabase
    .from('moments')
    .select('storage_path')
    .eq('user_id', userId)
    .maybeSingle()

  const takenAt = new Date()
  const expiresAt = new Date(takenAt.getTime() + DAY_MS)

  const { error: rowError } = await supabase.from('moments').upsert(
    {
      user_id: userId,
      storage_path: path,
      taken_at: takenAt.toISOString(),
      expires_at: expiresAt.toISOString(),
    },
    { onConflict: 'user_id' },
  )

  if (rowError) {
    await supabase.storage.from(BUCKET).remove([path])
    throw rowError
  }

  const oldPath = previous?.storage_path
  if (oldPath && oldPath !== path) {
    await supabase.storage.from(BUCKET).remove([oldPath])
  }

  const url = await signPath(path)
  if (!url) throw new Error('No se pudo abrir la foto')

  return { userId, path, takenAt, expiresAt, url }
}

// Avisa en vivo cuando cualquiera de los dos sube o borra un momento.
export const subscribeToMoments = (
  channelName: string,
  onChange: () => void,
): (() => void) => {
  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'moments' },
      () => onChange(),
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}

// Borra las fotos vencidas de ambos. Se llama al abrir la app.
export const cleanupExpiredMoments = async (): Promise<void> => {
  const { data } = await supabase
    .from('moments')
    .select('user_id, storage_path')
    .lte('expires_at', new Date().toISOString())

  if (!data?.length) return

  const paths = data.map((row) => row.storage_path)
  const { error } = await supabase.storage.from(BUCKET).remove(paths)

  if (error) {
    console.log('Momentos: no se pudieron borrar los archivos vencidos:', error.message)
    return
  }

  await supabase
    .from('moments')
    .delete()
    .in('user_id', data.map((row) => row.user_id))
}
