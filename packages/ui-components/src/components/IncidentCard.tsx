import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ViewStyle,
  StyleProp,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { StatusBadge } from './StatusBadge';

export interface IncidentCardProps {
  incidentId: string;
  categoryAr: string;
  categoryEn: string;
  severityLevel: 'ESI_1' | 'ESI_2' | 'ESI_3' | 'ESI_4' | 'ESI_5';
  governorate: string;
  landmarkAr?: string;
  distanceMeters?: number;
  timeAgoMinutes?: number;
  onAccept?: () => void;
  onViewDetails?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const IncidentCard: React.FC<IncidentCardProps> = ({
  incidentId,
  categoryAr,
  categoryEn,
  severityLevel,
  governorate,
  landmarkAr,
  distanceMeters,
  timeAgoMinutes,
  onAccept,
  onViewDetails,
  style,
}) => {
  const { tokens, t, isRTL } = useTheme();

  const getTriageColor = () => {
    switch (severityLevel) {
      case 'ESI_1':
        return tokens.colors.triage.esi1Resuscitation;
      case 'ESI_2':
        return tokens.colors.triage.esi2Emergent;
      case 'ESI_3':
        return tokens.colors.triage.esi3Urgent;
      case 'ESI_4':
        return tokens.colors.triage.esi4LessUrgent;
      case 'ESI_5':
      default:
        return tokens.colors.triage.esi5NonUrgent;
    }
  };

  const triageColor = getTriageColor();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: tokens.colors.surface.card,
          borderRadius: tokens.radii.md,
          borderColor: tokens.colors.surface.border,
          borderStartWidth: tokens.cards.triageIndicatorWidth,
          borderStartColor: triageColor,
        },
        style,
      ]}
      accessible={true}
      accessibilityLabel={`${t(categoryAr, categoryEn)}, ${governorate}`}
    >
      {/* Header: ESI Badge and Time/Distance */}
      <View
        style={[
          styles.headerRow,
          { flexDirection: isRTL ? 'row-reverse' : 'row' },
        ]}
      >
        <StatusBadge
          type="esi"
          value={severityLevel}
          labelAr={severityLevel}
          labelEn={severityLevel}
        />

        <View
          style={[
            styles.metaContainer,
            { flexDirection: isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          {distanceMeters !== undefined && (
            <Text style={[styles.metaText, { color: tokens.colors.brand.primary }]}>
              📍 {(distanceMeters / 1000).toFixed(1)} {t('كم', 'km')}
            </Text>
          )}

          {timeAgoMinutes !== undefined && (
            <Text
              style={[
                styles.metaText,
                { color: tokens.colors.text.tertiary, marginStart: 8 },
              ]}
            >
              ⏱️ {t(`منذ ${timeAgoMinutes} دقيقة`, `${timeAgoMinutes}m ago`)}
            </Text>
          )}
        </View>
      </View>

      {/* Incident Category Title */}
      <Text
        style={[
          styles.categoryTitle,
          {
            color: tokens.colors.text.primary,
            fontFamily: isRTL ? tokens.typography.fontFamily.arabic : tokens.typography.fontFamily.latin,
            fontSize: tokens.typography.fontSize.callout,
            textAlign: isRTL ? 'right' : 'left',
          },
        ]}
      >
        {t(categoryAr, categoryEn)}
      </Text>

      {/* Landmark Address Description */}
      {landmarkAr && (
        <Text
          numberOfLines={2}
          style={[
            styles.landmarkText,
            {
              color: tokens.colors.text.secondary,
              fontFamily: isRTL ? tokens.typography.fontFamily.arabic : tokens.typography.fontFamily.latin,
              textAlign: isRTL ? 'right' : 'left',
            },
          ]}
        >
          📌 {governorate}: {landmarkAr}
        </Text>
      )}

      {/* Action Buttons */}
      <View
        style={[
          styles.actionsRow,
          { flexDirection: isRTL ? 'row-reverse' : 'row' },
        ]}
      >
        {onAccept && (
          <Pressable
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={t('قبول الاستجابة للبلاغ والانطلاق', 'Accept dispatch and proceed')}
            onPress={onAccept}
            style={[
              styles.acceptButton,
              { backgroundColor: tokens.colors.action.primary, borderRadius: tokens.radii.md },
            ]}
          >
            <Text style={styles.acceptButtonText}>
              {t('قبول والانطلاق ⚡', 'Accept & Go ⚡')}
            </Text>
          </Pressable>
        )}

        {onViewDetails && (
          <Pressable
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={t('عرض التفاصيل السريرية للبلاغ', 'View incident clinical details')}
            onPress={onViewDetails}
            style={[
              styles.detailsButton,
              {
                borderColor: tokens.colors.brand.primary,
                borderRadius: tokens.radii.md,
                marginStart: tokens.spacing.sm,
              },
            ]}
          >
            <Text style={[styles.detailsButtonText, { color: tokens.colors.brand.primary }]}>
              {t('التفاصيل', 'Details')}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    padding: 16,
    marginVertical: 6,
    elevation: 3,
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  headerRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  metaContainer: {
    alignItems: 'center',
  },
  metaText: {
    fontSize: 12,
    fontWeight: '600',
  },
  categoryTitle: {
    fontWeight: '700',
    marginBottom: 6,
  },
  landmarkText: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  actionsRow: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  acceptButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  acceptButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  detailsButton: {
    borderWidth: 1.5,
    minHeight: 44,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  detailsButtonText: {
    fontWeight: '700',
    fontSize: 14,
  },
});
