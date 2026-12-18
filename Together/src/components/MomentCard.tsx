// src/components/MomentCard.tsx
import { View, Text, Image, Pressable, StyleSheet } from 'react-native'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons'
import { ThemeColors, useTheme } from '../contexts/ThemeContext'
import { i18n } from '../utils/i18n'
import { useLanguage } from '../contexts/LanguageContext'

type Props = {
  variant?: 'compact' | 'polaroid'
  photoUri?: string | null
  title?: string            // compact: "Momento de hoy"
  description?: string      // compact: texto bajo el título
  timeLabel?: string        // polaroid: "HOY · 9:45 PM"
  expiresAt?: Date | null   // cuándo se borra
  onPress?: () => void
}

const hoursLeft = (d?: Date | null) =>
  d ? Math.max(0, Math.ceil((d.getTime() - Date.now()) / 3600000)) : null

export default function MomentCard({
  variant = 'compact', photoUri, title, description, timeLabel, expiresAt, onPress,
}: Props) {
  const { colors } = useTheme()
  const { language } = useLanguage()
  const t = (key: string, options?: object) => i18n.t(key, options)
  const styles = getStyles(colors)
  const left = hoursLeft(expiresAt)

  const photo = photoUri ? (
    <Image source={{ uri: photoUri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
  ) : (
    <MaterialDesignIcons name="camera" size={variant === 'polaroid' ? 40 : 26} color={colors.primarydark} style={{ opacity: 0.6 }} />
  )

  if (variant === 'polaroid') {
    return (
      <Pressable onPress={onPress} disabled={!onPress} style={styles.polaroid}>
        <View style={styles.polaroidPhoto}>{photo}</View>
        <View style={styles.polaroidFooter}>
          <Text style={styles.mono}>{timeLabel}</Text>
          {left !== null && (
            <Text style={styles.stamp}>{t('momentCard.expiresIn', { hours: left })}</Text>
          )}
        </View>
      </Pressable>
    )
  }

  return (
    <Pressable onPress={onPress} disabled={!onPress} style={styles.compact}>
      <View style={styles.compactPhoto}>{photo}</View>
      <View style={styles.compactText}>
        <Text style={styles.title}>{title}</Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>
    </Pressable>
  )
}

const getStyles = (c: ThemeColors) =>
  StyleSheet.create({
    compact: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: c.card, borderWidth: 1.5, borderColor: c.primarydark,
      borderRadius: 12, padding: 14,
    },
    compactPhoto: {
      width: 76, height: 76, borderRadius: 6, overflow: 'hidden',
      borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.primarydark,
      alignItems: 'center', justifyContent: 'center',
    },
    compactText: { flex: 1, gap: 4 },
    title: { fontFamily: 'Figtree_700Bold', fontSize: 17, color: c.primarydark },
    description: {
      fontFamily: 'Figtree_400Regular', fontSize: 14, lineHeight: 20,
      color: c.primarydark, opacity: 0.7,
    },

    polaroid: {
      alignSelf: 'center', width: 300, gap: 14,
      backgroundColor: c.card, borderWidth: 1.5, borderColor: c.primarydark,
      padding: 14, paddingBottom: 18,
      transform: [{ rotate: '-1.5deg' }],
    },
    polaroidPhoto: {
      width: '100%', height: 290, overflow: 'hidden',
      borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.primarydark,
      alignItems: 'center', justifyContent: 'center',
    },
    polaroidFooter: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10,
    },
    mono: { fontFamily: 'DMMono_400Regular', fontSize: 13, letterSpacing: 1, color: c.primarydark },
    stamp: {
      fontFamily: 'DMMono_400Regular', fontSize: 12, letterSpacing: 1,
      color: c.primaryred, borderWidth: 1.5, borderColor: c.primaryred,
      paddingVertical: 3, paddingHorizontal: 7,
      transform: [{ rotate: '2deg' }],
    },
  })