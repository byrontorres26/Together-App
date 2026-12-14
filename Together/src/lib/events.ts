import { supabase } from './supabase'

export type EventKind = 'call' | 'visit'

export type EventRow = {
  id: string
  title: string
  kind: EventKind
  starts_at: string
}

const COLUMNS = 'id, title, kind, starts_at'

export const getEvents = async (): Promise<EventRow[]> => {
  const { data, error } = await supabase
    .from('events')
    .select(COLUMNS)
    .order('starts_at', { ascending: true })

  if (error) throw error

  return (data ?? []) as EventRow[]
}

export const createEvent = async (event: {
  title: string
  kind: EventKind
  startsAt: string
}): Promise<EventRow> => {
  const { data, error } = await supabase
    .from('events')
    .insert({ title: event.title, kind: event.kind, starts_at: event.startsAt })
    .select(COLUMNS)
    .single()

  if (error) throw error

  return data as EventRow
}

export const deleteEvent = async (id: string): Promise<void> => {
  const { error } = await supabase.from('events').delete().eq('id', id)

  if (error) throw error
}

// Avisa en vivo cuando cualquiera de los dos agrega, cambia o borra un plan.
export const subscribeToEvents = (
  channelName: string,
  onChange: () => void,
): (() => void) => {
  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'events' },
      () => onChange(),
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}
