import { Modal, View, Text, Pressable, ScrollView, StyleSheet } from 'react-native'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { ThemeColors, useTheme } from '../contexts/ThemeContext'

type Props = {
  visible: boolean
  value: string
  onClose: () => void
  onSelect: (zone: string) => void
}

export const ZONES = [
  { value: 'America/Tegucigalpa', label: 'Tegucigalpa, Honduras' },
  { value: 'America/Guatemala', label: 'Guatemala' },
  { value: 'America/El_Salvador', label: 'San Salvador' },
  { value: 'America/Managua', label: 'Managua' },
  { value: 'America/Costa_Rica', label: 'San José' },
  { value: 'America/Panama', label: 'Panamá' },
  { value: 'America/Mexico_City', label: 'Ciudad de México' },
  { value: 'America/Monterrey', label: 'Monterrey' },
  { value: 'America/Tijuana', label: 'Tijuana' },
  { value: 'America/Bogota', label: 'Bogotá' },
  { value: 'America/Lima', label: 'Lima' },
  { value: 'America/Caracas', label: 'Caracas' },
  { value: 'America/Santiago', label: 'Santiago' },
  { value: 'America/Argentina/Buenos_Aires', label: 'Buenos Aires' },
  { value: 'America/Sao_Paulo', label: 'São Paulo' },
  { value: 'America/New_York', label: 'Nueva York' },
  { value: 'America/Chicago', label: 'Chicago' },
  { value: 'America/Denver', label: 'Denver' },
  { value: 'America/Los_Angeles', label: 'Los Ángeles' },
  { value: 'Europe/Madrid', label: 'Madrid' },
]

export const zoneLabel = (zone: string) =>
  ZONES.find((z) => z.value === zone)?.label ?? zone.split('/').pop()?.replace(/_/g, ' ') ?? zone

export default function ZonePickerModal({ visible, value, onClose, onSelect }: Props) {
  const { colors } = useTheme()
  const styles = getStyles(colors)

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Cerrar" />

        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.heading}>Mi zona horaria</Text>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {ZONES.map((zone) => {
              const active = zone.value === value
              return (
                <Pressable
                  key={zone.value}
                  onPress={() => onSelect(zone.value)}
                  style={[styles.option, active && styles.optionActive]}
                >
                  <Text style={[styles.optionText, active && styles.optionTextActive]}>
                    {zone.label}
                  </Text>
                  {active && (
                    <MaterialDesignIcons name="check" size={20} color={colors.primaryred} />
                  )}
                </Pressable>
              )
            })}
          </ScrollView>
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
      maxHeight: '80%',
      backgroundColor: c.background,
      borderTopLeftRadius: 20, borderTopRightRadius: 20,
      borderWidth: 1.5, borderBottomWidth: 0, borderColor: c.primarydark,
      paddingTop: 16, paddingBottom: 32, gap: 14,
    },
    handle: {
      alignSelf: 'center', width: 44, height: 4, borderRadius: 2,
      backgroundColor: c.primarydark, opacity: 0.3,
    },
    heading: {
      fontFamily: 'YoungSerif_400Regular', fontSize: 28, color: c.primarydark,
      paddingHorizontal: 24,
    },
    list: { paddingHorizontal: 24 },
    option: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: c.offsetwhite,
    },
    optionActive: { backgroundColor: c.card, borderRadius: 8, paddingHorizontal: 8 },
    optionText: { fontFamily: 'Figtree_500Medium', fontSize: 16, color: c.primarydark },
    optionTextActive: { color: c.primaryred },
  })
