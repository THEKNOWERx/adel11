import React from 'react';
import { View, Text, Pressable, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface EmptyStateProps {
  icon?: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  actionTitleAr?: string;
  actionTitleEn?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = '📋',
  titleAr,
  titleEn,
  descriptionAr,
  descriptionEn,
  actionTitleAr,
  actionTitleEn,
  onAction,
  style,
}) => {
  const { tokens, t, isRTL } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: tokens.colors.surface.card,
          borderRadius: tokens.radii.lg,
          padding: tokens.spacing.xl,
        },
        style,
      ]}
      accessible={true}
    >
      <Text style={styles.icon}>{icon}</Text>

      <Text
        style={[
          styles.title,
          {
            color: tokens.colors.text.primary,
            fontFamily: isRTL
              ? tokens.typography.fontFamily.arabic
              : tokens.typography.fontFamily.latin,
            fontSize: tokens.typography.fontSize.title3,
          },
        ]}
      >
        {t(titleAr, titleEn)}
      </Text>

      <Text
        style={[
          styles.description,
          {
            color: tokens.colors.text.secondary,
            fontFamily: isRTL
              ? tokens.typography.fontFamily.arabic
              : tokens.typography.fontFamily.latin,
            fontSize: tokens.typography.fontSize.subhead,
          },
        ]}
      >
        {t(descriptionAr, descriptionEn)}
      </Text>

      {actionTitleAr && actionTitleEn && onAction && (
        <Pressable
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={t(actionTitleAr, actionTitleEn)}
          onPress={onAction}
          style={[
            styles.actionButton,
            {
              backgroundColor: tokens.colors.brand.primary,
              borderRadius: tokens.radii.md,
              marginTop: tokens.spacing.lg,
            },
          ]}
        >
          <Text style={styles.actionButtonText}>{t(actionTitleAr, actionTitleEn)}</Text>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  icon: {
    fontSize: 48,
    marginBottom: 12,
  },
  title: {
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  description: {
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 280,
  },
  actionButton: {
    minHeight: 46,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
