import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Linking,
  ViewStyle,
  StyleProp,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface MedicalFacilityCardProps {
  nameAr: string;
  nameEn: string;
  facilityTypeAr: string;
  facilityTypeEn: string;
  distanceKm: number;
  hasEmergencyRoom: boolean;
  is24_7: boolean;
  phone?: string;
  addressAr?: string;
  onNavigate: () => void;
  style?: StyleProp<ViewStyle>;
}

export const MedicalFacilityCard: React.FC<MedicalFacilityCardProps> = ({
  nameAr,
  nameEn,
  facilityTypeAr,
  facilityTypeEn,
  distanceKm,
  hasEmergencyRoom,
  is24_7,
  phone,
  addressAr,
  onNavigate,
  style,
}) => {
  const { tokens, t, isRTL } = useTheme();

  const handleCall = () => {
    if (phone) {
      Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`).catch(() => {});
    }
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: tokens.colors.surface.card,
          borderRadius: tokens.radii.md,
          borderColor: tokens.colors.surface.border,
          padding: tokens.spacing.base,
        },
        style,
      ]}
      accessible={true}
      accessibilityLabel={`${t(nameAr, nameEn)}, ${distanceKm} ${t('كيلومتر', 'km')}`}
    >
      {/* Top Header: Name and Distance */}
      <View
        style={[
          styles.headerRow,
          { flexDirection: isRTL ? 'row-reverse' : 'row' },
        ]}
      >
        <View style={styles.titleContainer}>
          <Text
            style={[
              styles.facilityName,
              {
                color: tokens.colors.text.primary,
                fontFamily: isRTL ? tokens.typography.fontFamily.arabic : tokens.typography.fontFamily.latin,
                fontSize: tokens.typography.fontSize.callout,
                textAlign: isRTL ? 'right' : 'left',
              },
            ]}
          >
            {t(nameAr, nameEn)}
          </Text>
          <Text
            style={[
              styles.facilityType,
              {
                color: tokens.colors.text.tertiary,
                fontFamily: isRTL ? tokens.typography.fontFamily.arabic : tokens.typography.fontFamily.latin,
                fontSize: tokens.typography.fontSize.caption1,
                textAlign: isRTL ? 'right' : 'left',
              },
            ]}
          >
            {t(facilityTypeAr, facilityTypeEn)}
          </Text>
        </View>

        <View
          style={[
            styles.distanceBadge,
            { backgroundColor: tokens.colors.brand.surface, borderRadius: tokens.radii.sm },
          ]}
        >
          <Text style={[styles.distanceText, { color: tokens.colors.brand.primary }]}>
            {distanceKm.toFixed(1)} {t('كم', 'km')}
          </Text>
        </View>
      </View>

      {/* Badges Row */}
      <View
        style={[
          styles.badgesRow,
          { flexDirection: isRTL ? 'row-reverse' : 'row' },
        ]}
      >
        {is24_7 && (
          <View
            style={[
              styles.badge,
              { backgroundColor: tokens.colors.action.surface, borderRadius: tokens.radii.sm },
            ]}
          >
            <Text style={[styles.badgeText, { color: tokens.colors.action.dark }]}>
              {t('مفتوح 24/7', '24/7 Open')}
            </Text>
          </View>
        )}

        {hasEmergencyRoom && (
          <View
            style={[
              styles.badge,
              { backgroundColor: tokens.colors.emergency.surface, borderRadius: tokens.radii.sm },
            ]}
          >
            <Text style={[styles.badgeText, { color: tokens.colors.emergency.dark }]}>
              {t('طوارئ مجهزة (ER)', 'Emergency Room')}
            </Text>
          </View>
        )}
      </View>

      {addressAr && (
        <Text
          numberOfLines={1}
          style={[
            styles.addressText,
            {
              color: tokens.colors.text.secondary,
              fontFamily: isRTL ? tokens.typography.fontFamily.arabic : tokens.typography.fontFamily.latin,
              textAlign: isRTL ? 'right' : 'left',
            },
          ]}
        >
          📍 {addressAr}
        </Text>
      )}

      {/* Actions Row */}
      <View
        style={[
          styles.actionsRow,
          { flexDirection: isRTL ? 'row-reverse' : 'row' },
        ]}
      >
        <Pressable
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={t('الملاحة إلى المستشفى', 'Navigate to facility')}
          onPress={onNavigate}
          style={[
            styles.actionButton,
            styles.navButton,
            { backgroundColor: tokens.colors.brand.primary, borderRadius: tokens.radii.md },
          ]}
        >
          <Text style={styles.actionButtonText}>
            {t('الملاحة بالخريطة 🗺️', 'Navigate 🗺️')}
          </Text>
        </Pressable>

        {phone && (
          <Pressable
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={t('الاتصال بالمستشفى', 'Call facility')}
            onPress={handleCall}
            style={[
              styles.actionButton,
              styles.callButton,
              {
                borderColor: tokens.colors.brand.primary,
                borderRadius: tokens.radii.md,
                marginStart: tokens.spacing.sm,
              },
            ]}
          >
            <Text style={[styles.callButtonText, { color: tokens.colors.brand.primary }]}>
              {t('اتصال 📞', 'Call 📞')}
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
    marginVertical: 6,
    elevation: 2,
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  headerRow: {
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleContainer: {
    flex: 1,
  },
  facilityName: {
    fontWeight: '700',
  },
  facilityType: {
    marginTop: 2,
  },
  distanceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginStart: 8,
  },
  distanceText: {
    fontSize: 13,
    fontWeight: '700',
  },
  badgesRow: {
    marginVertical: 8,
    flexWrap: 'wrap',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginEnd: 6,
    marginBottom: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  addressText: {
    fontSize: 13,
    marginBottom: 12,
  },
  actionsRow: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  actionButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButton: {
    flex: 1,
  },
  callButton: {
    borderWidth: 1.5,
    minWidth: 90,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  callButtonText: {
    fontWeight: '700',
    fontSize: 14,
  },
});
