import { useState } from 'react'
import { Modal, View, Text, Pressable, Platform, StyleSheet } from 'react-native'
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker'
import { ThemeColors, useTheme } from '../contexts/ThemeContext'
import { i18n } from '../utils/i18n'
import { useLanguage } from '../contexts/LanguageContext'
import CustomButton from './CustomButton'
import { formatDateKey, parseDateKey, toDateKey } from '../utils/types/dates'

type Props = {
  visible: boolean
  title: string
  value: string | null       // YYYY-MM-DD
  onClose: () => void
  onSave: (dateKey: string) => void
}

export default function DatePickerModal({ visible, title, value, onClose, onSave }: Props) {
  const { colors, isDark } = useTheme()
  const { language } = useLanguage()
  const t = (key: string, options?: object) => i18n.t(key, options)
  const styles = getStyles(colors)
  const [date, setDate] = useState(() => (value ? parseDateKey(value) : new Date()))
  const [picker, setPicker] = useState(Platform.OS === 'ios')

  const onPick = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setPicker(false)
    if (event.type === 'set' && selected) setDate(selected)
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Cerrar" />

        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.heading}>{title}</Text>
          <Text style={styles.value}>{formatDateKey(toDateKey(date))}</Text>

          {Platform.OS === 'android' && !picker && (
            <CustomButton
              title={t('datePicker.pickDate')}
              variant="secondary"
              onPressButton={() => setPicker(true)}
            />
          )}

          {picker && (
            <DateTimePicker
              value={date}
              mode="date"
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              locale={language}
              themeVariant={isDark ? 'dark' : 'light'}
              onChange={onPick}
            />
          )}

          <View style={styles.actions}>
            <View style={styles.half}>
              <CustomButton title="Cancelar" variant="secondary" onPressButton={onClose} />
            </View>
            <View style={styles.half}>
              <CustomButton title="Guardar" onPressButton={() => onSave(toDateKey(date))} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  )
}

const getStyles = (c: ThemeColors) =>
  StyleSheet.create({
    root: { flex: 1, justifyContent: 'flex-end' },
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
    sheet: {
      backgroundColor: c.background,
      borderTopLeftRadius: 20, borderTopRightRadius: 20,
      borderWidth: 1.5, borderBottomWidth: 0, borderColor: c.primarydark,
      paddingHorizontal: 24, paddingTop: 16, paddingBottom: 32, gap: 16,
    },
    handle: {
      alignSelf: 'center', width: 44, height: 4, borderRadius: 2,
      backgroundColor: c.primarydark, opacity: 0.3,
    },
    heading: { fontFamily: 'YoungSerif_400Regular', fontSize: 28, color: c.primarydark },
    value: { fontFamily: 'DMMono_500Medium', fontSize: 17, color: c.primarydark },
    actions: { flexDirection: 'row', gap: 12, marginTop: 4 },
    half: { flex: 1 },
  })
