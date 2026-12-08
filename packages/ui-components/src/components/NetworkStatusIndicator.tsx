import React from 'react';
import { View, Text, Pressable, Linking, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface NetworkStatusIndicatorProps {
  isOffline: boolean;
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const NetworkStatusIndicator: React.FC<NetworkStatusIndicatorProps> = ({
  isOffline,
  onRetry,
  style,
}) => {
  const { tokens, t, isRTL } = useTheme();

  if (!isOffline) return null;

  const handleCall911 = () => {
    Linking.openURL('tel:911').catch(() => {});
  };

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: tokens.colors.neutral[900],
          paddingHorizontal: tokens.spacing.base,
          paddingVertical: tokens.spacing.sm,
          flexDirection: isRTL ? 'row-reverse' : 'row',
        },
        style,
      ]}
      accessible={true}
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      accessibilityLabel={t(
        'تنبيه: أنت في وضع عدم الاتصال بالإنترنت. الإسعافات الأولية والاتصال بـ 911 متاحة محلياً.',
        'Alert: Offline mode active. Local first aid and direct 911 calling remain functional.',
      )}
    >
      <View style={styles.textContainer}>
        <Text
          style={[
            styles.titleText,
            {
              color: '#F8FAFC',
              fontFamily: isRTL
                ? tokens.typography.fontFamily.arabic
                : tokens.typography.fontFamily.latin,
              textAlign: isRTL ? 'right' : 'left',
            },
          ]}
        >
          ⚡ {t('أنت في وضع عدم الاتصال (Offline)', 'You are offline')}
        </Text>
        <Text
          style={[
            styles.descText,
            {
              color: '#94A3B8',
              fontFamily: isRTL
                ? tokens.typography.fontFamily.arabic
                : tokens.typography.fontFamily.latin,
              textAlign: isRTL ? 'right' : 'left',
            },
          ]}
        >
          {t(
            'الإسعافات الأولية متاحة محلياً. للطلب العاجل اتصل بـ 911.',
            'Local first aid ready. For urgent help, call 911.',
          )}
        </Text>
      </View>

      <View style={[styles.actionsContainer, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        <Pressable
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={t('اتصال فوري بالدفاع المدني 911', 'Call Civil Defense 911')}
          onPress={handleCall911}
          style={[styles.call911Pill, { backgroundColor: tokens.colors.emergency.base }]}
        >
          <Text style={styles.call911Text}>📞 911</Text>
        </Pressable>

        {onRetry && (
          <Pressable
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={t('إعادة فحص الاتصال', 'Retry connection check')}
            onPress={onRetry}
            style={[styles.retryPill, { borderColor: '#475569', marginStart: 6 }]}
          >
            <Text style={styles.retryText}>🔄</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  textContainer: {
    flex: 1,
    marginEnd: 8,
  },
  titleText: {
    fontSize: 13,
    fontWeight: '700',
  },
  descText: {
    fontSize: 11,
    marginTop: 2,
  },
  actionsContainer: {
    alignItems: 'center',
  },
  call911Pill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9999,
  },
  call911Text: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  retryPill: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  retryText: {
    fontSize: 12,
  },
});
