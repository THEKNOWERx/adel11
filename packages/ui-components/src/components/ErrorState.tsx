import React from 'react';
import {
  View,
  Text,
  Pressable,
  Linking,
  StyleSheet,
  ViewStyle,
  StyleProp,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface ErrorStateProps {
  titleAr: string;
  titleEn: string;
  descriptionAr?: string;
  descriptionEn?: string;
  onRetry?: () => void;
  showCall911?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  titleAr,
  titleEn,
  descriptionAr,
  descriptionEn,
  onRetry,
  showCall911 = true,
  style,
}) => {
  const { tokens, t, isRTL } = useTheme();

  const handleCall911 = () => {
    Linking.openURL('tel:911').catch(() => {});
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: tokens.colors.status.errorSurface,
          borderColor: tokens.colors.status.error,
          borderRadius: tokens.radii.md,
          padding: tokens.spacing.base,
        },
        style,
      ]}
      accessible={true}
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
    >
      <Text style={styles.errorIcon}>⚠️</Text>

      <Text
        style={[
          styles.title,
          {
            color: tokens.colors.status.error,
            fontFamily: isRTL ? tokens.typography.fontFamily.arabic : tokens.typography.fontFamily.latin,
            fontSize: tokens.typography.fontSize.callout,
            textAlign: isRTL ? 'right' : 'left',
          },
        ]}
      >
        {t(titleAr, titleEn)}
      </Text>

      {(descriptionAr || descriptionEn) && (
        <Text
          style={[
            styles.description,
            {
              color: tokens.colors.text.primary,
              fontFamily: isRTL ? tokens.typography.fontFamily.arabic : tokens.typography.fontFamily.latin,
              fontSize: tokens.typography.fontSize.subhead,
              textAlign: isRTL ? 'right' : 'left',
            },
          ]}
        >
          {t(descriptionAr || '', descriptionEn || '')}
        </Text>
      )}

      {/* Action Buttons */}
      <View
        style={[
          styles.actionsRow,
          { flexDirection: isRTL ? 'row-reverse' : 'row' },
        ]}
      >
        {onRetry && (
          <Pressable
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={t('إعادة المحاولة', 'Retry action')}
            onPress={onRetry}
            style={[
              styles.retryButton,
              { backgroundColor: tokens.colors.brand.primary, borderRadius: tokens.radii.sm },
            ]}
          >
            <Text style={styles.retryText}>
              {t('إعادة المحاولة 🔄', 'Retry 🔄')}
            </Text>
          </Pressable>
        )}

        {showCall911 && (
          <Pressable
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={t('اتصال مباشر بطوارئ 911', 'Direct call to 911')}
            onPress={handleCall911}
            style={[
              styles.callButton,
              {
                backgroundColor: tokens.colors.emergency.base,
                borderRadius: tokens.radii.sm,
                marginStart: tokens.spacing.sm,
              },
            ]}
          >
            <Text style={styles.callText}>
              {t('اتصال بـ 911 📞', 'Call 911 📞')}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1.5,
    marginVertical: 12,
  },
  errorIcon: {
    fontSize: 28,
    marginBottom: 6,
  },
  title: {
    fontWeight: '700',
    marginBottom: 4,
  },
  description: {
    lineHeight: 20,
    marginBottom: 12,
  },
  actionsRow: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginTop: 4,
  },
  retryButton: {
    minHeight: 40,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  callButton: {
    minHeight: 40,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
});
