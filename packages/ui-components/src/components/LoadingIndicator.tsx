import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface LoadingIndicatorProps {
  messageAr?: string;
  messageEn?: string;
  variant?: 'spinner' | 'skeleton' | 'metronome';
  style?: StyleProp<ViewStyle>;
}

export const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({
  messageAr = 'جاري التحميل...',
  messageEn = 'Loading...',
  variant = 'spinner',
  style,
}) => {
  const { tokens, t, isRTL } = useTheme();

  const message = t(messageAr, messageEn);

  if (variant === 'skeleton') {
    return (
      <View
        style={[styles.skeletonContainer, style]}
        accessible={true}
        accessibilityRole="progressbar"
        accessibilityLabel={message}
      >
        <View
          style={[
            styles.skeletonLine,
            { width: '80%', height: 18, backgroundColor: tokens.colors.neutral[200] },
          ]}
        />
        <View
          style={[
            styles.skeletonLine,
            { width: '95%', height: 14, backgroundColor: tokens.colors.neutral[200], marginTop: 8 },
          ]}
        />
        <View
          style={[
            styles.skeletonLine,
            { width: '60%', height: 14, backgroundColor: tokens.colors.neutral[200], marginTop: 8 },
          ]}
        />
      </View>
    );
  }

  return (
    <View
      style={[styles.container, style]}
      accessible={true}
      accessibilityRole="progressbar"
      accessibilityLabel={message}
      accessibilityLiveRegion="polite"
    >
      <ActivityIndicator size="large" color={tokens.colors.brand.primary} />
      {message && (
        <Text
          style={[
            styles.message,
            {
              color: tokens.colors.text.secondary,
              fontFamily: isRTL
                ? tokens.typography.fontFamily.arabic
                : tokens.typography.fontFamily.latin,
              fontSize: tokens.typography.fontSize.subhead,
              marginTop: tokens.spacing.sm,
            },
          ]}
        >
          {message}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    fontWeight: '500',
    textAlign: 'center',
  },
  skeletonContainer: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    marginVertical: 8,
  },
  skeletonLine: {
    borderRadius: 6,
  },
});
