import { useState } from 'react'
import {
  Modal, View, Text, TextInput, Pressable, ScrollView,
  KeyboardAvoidingView, Platform, StyleSheet,
} from 'react-native'
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker'
import { ThemeColors, useTheme } from '../contexts/ThemeContext'
import { i18n } from '../utils/i18n'
import { useLanguage } from '../contexts/LanguageContext'
import CustomButton from './CustomButton'
import { CoupleEvent, EVENT_BLUE } from './EventCard'

type Props = {
  visible: boolean
  partnerZone: string
  initialDate?: Date          // día seleccionado en el calendario
  onClose: () => void
  onSave: (event: Omit<CoupleEvent, 'id'>) => void
}

const withDefaultTime = (d?: Date) => {
  const base = d ? new Date(d) : new Date()
  base.setHours(20, 0, 0, 0)
  return base
}

export default function AddEventModal({ visible, partnerZone, initialDate, onClose, onSave }: Props) {
  const { colors } = useTheme()
  const { language } = useLanguage()
  const t = (key: string, options?: object) => i18n.t(key, options)
  const styles = getStyles(colors)

  const KINDS: { value: CoupleEvent['kind']; label: string }[] = [
    { value: 'call', label: t('addEvent.call') },
    { value: 'visit', label: t('addEvent.visit') },
  ]

  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<CoupleEvent['kind']>('call')
  const [when, setWhen] = useState(withDefaultTime(initialDate))
  const [picker, setPicker] = useState<'date' | 'time' | null>(null)

  const reset = () => {
    setTitle(''); setKind('call'); setWhen(withDefaultTime(initialDate)); setPicker(null)
  }
  const close = () => { reset(); onClose() }

  const onPick = (_: DateTimePickerEvent, value?: Date) => {
    if (Platform.OS === 'android') setPicker(null)   // en Android el selector se cierra solo
    if (value) setWhen(value)
  }

  const dateLabel = new Intl.DateTimeFormat(language, {
    weekday: 'short', day: 'numeric', month: 'short',
  }).format(when).replace(/\./g, '')
  const timeLabel = new Intl.DateTimeFormat(language, {
    hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(when).toUpperCase()
  const partnerTime = new Intl.DateTimeFormat(language, {
    hour: 'numeric', minute: '2-digit', hour12: true, timeZone: partnerZone,
  }).format(when).toUpperCase()

  const save = () => {
    onSave({
      title: title.trim() || KINDS.find(k => k.value === kind)!.label,
      startsAt: when.toISOString(),   // UTC
      kind,
    })
    reset()
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView style={styles.root} behavior="padding">
        <Pressable style={styles.backdrop} onPress={close} accessibilityLabel={t('common.close')} />

        <View style={styles.sheet}>
          <View style={styles.handle} />
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.heading}>{t('addEvent.title')}</Text>

            <View style={styles.field}>
              <Text style={styles.label}>{t('addEvent.type')}</Text>
              <View style={styles.kinds}>
                {KINDS.map(k => {
                  const active = kind === k.value
                  const tint = k.value === 'visit' ? colors.primaryred : EVENT_BLUE
                  return (
                    <Pressable
                      key={k.value}
                      onPress={() => setKind(k.value)}
                      style={[styles.kind, active && { backgroundColor: tint, borderColor: tint }]}
                    >
                      <Text style={[styles.kindText, active && { color: '#FFFFFF' }]}>{k.label}</Text>
                    </Pressable>
                  )
                })}
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('addEvent.name')}</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder={KINDS.find(k => k.value === kind)!.label}
                placeholderTextColor={colors.primarydark + '80'}
                maxLength={40}
                style={styles.input}
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.field, { flex: 1 }]}>
                <Text style={styles.label}>{t('addEvent.day')}</Text>
                <Pressable
                  onPress={() => setPicker(p => (p === 'date' ? null : 'date'))}
                  style={styles.pill}
                >
                  <Text style={styles.pillText}>{dateLabel}</Text>
                </Pressable>
              </View>
              <View style={[styles.field, { flex: 1 }]}>
                <Text style={styles.label}>{t('addEvent.timeYours')}</Text>
                <Pressable
                  onPress={() => setPicker(p => (p === 'time' ? null : 'time'))}
                  style={styles.pill}
                >
                  <Text style={styles.pillText}>{timeLabel}</Text>
                </Pressable>
              </View>
            </View>

            {picker && (
              <DateTimePicker
                value={when}
                mode={picker}
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                minimumDate={picker === 'date' ? new Date() : undefined}
                minuteInterval={5}
                onChange={onPick}
                themeVariant={colors.background === '#F2EBDD' ? 'light' : 'dark'}
              />
            )}

            <Text style={styles.hint}>{t('addEvent.partnerTime', { time: partnerTime })}</Text>

            <View style={styles.actions}>
              <CustomButton title={t('addEvent.save')} variant="primary" onPressButton={save} />
              <CustomButton title={t('common.cancel')} variant="secondary" onPressButton={close} />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const getStyles = (c: ThemeColors) =>
  StyleSheet.create({
    root: { flex: 1, justifyContent: 'flex-end' },
    backdrop: { backgroundColor: 'rgba(0,0,0,0.45)' },
    sheet: {
      maxHeight: '88%',
      backgroundColor: c.background,
      borderTopLeftRadius: 20, borderTopRightRadius: 20,
      borderWidth: 1.5, borderBottomWidth: 0, borderColor: c.primarydark,
    },
    handle: {
      alignSelf: 'center', width: 44, height: 4, borderRadius: 2,
      backgroundColor: c.primarydark, opacity: 0.3, marginTop: 10,
    },
    content: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 32, gap: 18 },
    heading: { fontFamily: 'YoungSerif_400Regular', fontSize: 28, color: c.primarydark },
    field: { gap: 8 },
    label: {
      fontFamily: 'DMMono_400Regular', fontSize: 12, letterSpacing: 2,
      color: c.primarydark, opacity: 0.7,
    },
    kinds: { flexDirection: 'row', gap: 10 },
    kind: {
      flex: 1, height: 48, borderRadius: 10, borderWidth: 1.5, borderColor: c.primarydark,
      alignItems: 'center', justifyContent: 'center', backgroundColor: c.card,
    },
    kindText: { fontFamily: 'Figtree_700Bold', fontSize: 15, color: c.primarydark },
    input: {
      height: 52, paddingHorizontal: 16, borderWidth: 1.5, borderColor: c.primarydark,
      borderRadius: 10, backgroundColor: c.card, color: c.primarydark,
      fontFamily: 'Figtree_400Regular', fontSize: 16,
    },
    row: { flexDirection: 'row', gap: 12 },
    pill: {
      height: 52, borderRadius: 10, borderWidth: 1.5, borderColor: c.primarydark,
      backgroundColor: c.card, alignItems: 'center', justifyContent: 'center',
    },
    pillText: { fontFamily: 'DMMono_500Medium', fontSize: 15, color: c.primarydark },
    hint: { fontFamily: 'Figtree_400Regular', fontSize: 14, color: c.primarydark, opacity: 0.7 },
    actions: { gap: 12, marginTop: 6 },
  })