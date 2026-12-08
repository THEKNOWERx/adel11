import React from 'react';
import {
  Pressable,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
  StyleProp,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface PrimaryButtonProps {
  titleAr: string;
  titleEn: string;
  onPress: () => void;
  variant?: 'navy' | 'teal';
  isLoading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  titleAr,
  titleEn,
  onPress,
  variant = 'navy',
  isLoading = false,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  style,
  textStyle,
}) => {
  const { tokens, t, isRTL } = useTheme();

  const title = t(titleAr, titleEn);
  const defaultA11yLabel = accessibilityLabel || title;

  const backgroundColor = disabled
    ? tokens.colors.neutral[300]
    : variant === 'teal'
      ? tokens.colors.action.primary
      : tokens.colors.brand.primary;

  const pressedBackgroundColor =
    variant === 'teal' ? tokens.colors.action.dark : tokens.colors.brand.primaryLight;

  return (
    <Pressable
      accessible={true}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || isLoading, busy: isLoading }}
      accessibilityLabel={defaultA11yLabel}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      disabled={disabled || isLoading}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: pressed ? pressedBackgroundColor : backgroundColor,
          minHeight: tokens.touchTargets.buttonPrimaryHeightPx,
          borderRadius: tokens.radii.lg,
          paddingHorizontal: tokens.spacing.xl,
        },
        style,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator size="small" color={tokens.colors.brand.contrastText} />
      ) : (
        <Text
          style={[
            styles.text,
            {
              color: disabled ? tokens.colors.neutral[500] : tokens.colors.brand.contrastText,
              fontFamily: isRTL
                ? tokens.typography.fontFamily.arabic
                : tokens.typography.fontFamily.latin,
              fontSize: tokens.typography.fontSize.callout,
              fontWeight: tokens.typography.fontWeight.semiBold,
              textAlign: 'center',
            },
            textStyle,
          ]}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  text: {
    includeFontPadding: false,
  },
});
