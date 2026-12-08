import React from 'react';
import { View, Text, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface StatusBadgeProps {
  type: 'esi' | 'status' | 'duty' | 'custom';
  value: string;
  labelAr: string;
  labelEn: string;
  customColor?: string;
  style?: StyleProp<ViewStyle>;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  type,
  value,
  labelAr,
  labelEn,
  customColor,
  style,
}) => {
  const { tokens, t, isRTL } = useTheme();

  const getBadgeStyle = () => {
    if (type === 'esi') {
      switch (value) {
        case 'ESI_1':
          return {
            bg: tokens.colors.emergency.surface,
            text: tokens.colors.triage.esi1Resuscitation,
          };
        case 'ESI_2':
          return { bg: '#FFEDD5', text: tokens.colors.triage.esi2Emergent };
        case 'ESI_3':
          return { bg: '#FEF3C7', text: tokens.colors.triage.esi3Urgent };
        case 'ESI_4':
          return { bg: '#DBEAFE', text: tokens.colors.triage.esi4LessUrgent };
        case 'ESI_5':
        default:
          return { bg: tokens.colors.action.surface, text: tokens.colors.triage.esi5NonUrgent };
      }
    }

    if (type === 'duty') {
      return value === 'ON_DUTY'
        ? { bg: tokens.colors.action.surface, text: tokens.colors.action.dark }
        : { bg: tokens.colors.neutral[200], text: tokens.colors.neutral[600] };
    }

    if (type === 'status') {
      switch (value) {
        case 'RESOLVED':
        case 'COMPLETED':
          return { bg: tokens.colors.status.successSurface, text: tokens.colors.status.success };
        case 'CANCELLED':
        case 'REJECTED':
          return { bg: tokens.colors.status.errorSurface, text: tokens.colors.status.error };
        case 'ON_SCENE':
        case 'RESPONDER_EN_ROUTE':
        case 'EN_ROUTE':
        case 'ARRIVED':
        case 'IN_PROGRESS':
          return { bg: tokens.colors.action.surface, text: tokens.colors.action.dark };
        default:
          return { bg: tokens.colors.brand.surface, text: tokens.colors.brand.primary };
      }
    }

    return {
      bg: customColor ? `${customColor}22` : tokens.colors.neutral[200],
      text: customColor || tokens.colors.text.primary,
    };
  };

  const badgeStyle = getBadgeStyle();

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: badgeStyle.bg,
          borderRadius: tokens.radii.full,
          paddingHorizontal: tokens.spacing.sm,
          paddingVertical: tokens.spacing.xxs + 1,
        },
        style,
      ]}
      accessible={true}
      accessibilityRole="text"
      accessibilityLabel={t(labelAr, labelEn)}
    >
      <Text
        style={[
          styles.text,
          {
            color: badgeStyle.text,
            fontFamily: isRTL
              ? tokens.typography.fontFamily.arabic
              : tokens.typography.fontFamily.latin,
            fontSize: tokens.typography.fontSize.caption2,
            fontWeight: tokens.typography.fontWeight.bold,
          },
        ]}
      >
        {t(labelAr, labelEn)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    includeFontPadding: false,
  },
});
