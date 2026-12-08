import React from 'react';
import { Pressable, Text, StyleSheet, ViewStyle, TextStyle, StyleProp } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface SecondaryButtonProps {
  titleAr: string;
  titleEn: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  icon?: React.ReactNode;
}

export const SecondaryButton: React.FC<SecondaryButtonProps> = ({
  titleAr,
  titleEn,
  onPress,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  style,
  textStyle,
  icon,
}) => {
  const { tokens, t, isRTL } = useTheme();

  const title = t(titleAr, titleEn);

  return (
    <Pressable
      accessible={true}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={accessibilityLabel || title}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        {
          minHeight: tokens.touchTargets.buttonPrimaryHeightPx,
          borderRadius: tokens.radii.lg,
          paddingHorizontal: tokens.spacing.xl,
          borderColor: disabled ? tokens.colors.neutral[300] : tokens.colors.brand.primary,
          borderWidth: 2,
          backgroundColor: pressed ? 'rgba(10, 37, 64, 0.05)' : 'transparent',
          flexDirection: isRTL ? 'row-reverse' : 'row',
        },
        style,
      ]}
    >
      {icon && <>{icon}</>}
      <Text
        style={[
          styles.text,
          {
            color: disabled ? tokens.colors.neutral[400] : tokens.colors.brand.primary,
            fontFamily: isRTL
              ? tokens.typography.fontFamily.arabic
              : tokens.typography.fontFamily.latin,
            fontSize: tokens.typography.fontSize.callout,
            fontWeight: tokens.typography.fontWeight.semiBold,
            marginHorizontal: icon ? 8 : 0,
            textAlign: 'center',
          },
          textStyle,
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    includeFontPadding: false,
  },
});
