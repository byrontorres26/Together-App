import { View, TextInput, StyleSheet, Pressable } from 'react-native';
import React, { useState } from 'react';
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { CustomInputProps } from '../utils/types/InputProps';
import { ThemeColors, useTheme } from '../contexts/ThemeContext';

export default function CustomInput({
  placeholder,
  onChangeText,
  variant = 'normal',
  value
}: CustomInputProps) {

  const { colors } = useTheme();
  const styles = getStyles(colors);

  const [showPassword, setShowPassword] = useState(false);

  const isPassword = variant === 'password';

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        onChangeText={onChangeText}
        value={value}
        secureTextEntry={isPassword && !showPassword}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
      />

      {isPassword && (
        <Pressable
          onPress={() => setShowPassword(!showPassword)}
          style={styles.icon}
        >
          <MaterialDesignIcons
            name={showPassword ? 'eye-off-outline' : 'eye-outline'}
            size={22}
            color={colors.textSecondary}
          />
        </Pressable>
      )}
    </View>
  );
}

const getStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.background,
      height: 48,
      borderRadius: 8,
      borderColor: colors.border,
      borderWidth: 1,
    },

    input: {
      flex: 1,
      height: '100%',
      paddingHorizontal: 20,
      fontFamily: 'Figtree_700Bold',
      color: colors.textSecondary,
    },

    icon: {
      paddingHorizontal: 14,
      height: '100%',
      justifyContent: 'center',
    },
  });
