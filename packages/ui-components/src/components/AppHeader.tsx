import React from 'react';
import { View, Text, Pressable, StyleSheet, Linking, ViewStyle, StyleProp } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface AppHeaderAction {
  labelAr: string;
  labelEn: string;
  onPress: () => void;
}

export interface AppHeaderProps {
  titleAr: string;
  titleEn: string;
  subtitleAr?: string;
  subtitleEn?: string;
  onBack?: () => void;
  /** Alias of `onBack`. */
  onBackPress?: () => void;
  /** Defaults to showing the back button whenever a back handler is provided. */
  showBack?: boolean;
  /** Alias of `showBack`. */
  showBackButton?: boolean;
  showLanguageToggle?: boolean;
  show911Call?: boolean;
  /** Alias of `show911Call`. */
  showCall911?: boolean;
  /** Optional trailing text action. Replaces the built-in language toggle when provided. */
  rightAction?: AppHeaderAction;
  style?: StyleProp<ViewStyle>;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  titleAr,
  titleEn,
  subtitleAr,
  subtitleEn,
  onBack,
  onBackPress,
  showBack,
  showBackButton,
  showLanguageToggle = true,
  show911Call,
  showCall911,
  rightAction,
  style,
}) => {
  const { tokens, t, isRTL, locale, toggleLocale } = useTheme();
  const backHandler = onBack ?? onBackPress;
  const shouldShowBack = (showBack ?? showBackButton ?? true) && backHandler !== undefined;
  const shouldShow911 = show911Call ?? showCall911 ?? true;
  const hasSubtitle = Boolean(subtitleAr || subtitleEn);

  const handleCall911 = () => {
    Linking.openURL('tel:911').catch(() => {
      // Direct call fallback
    });
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: tokens.colors.brand.primary,
          minHeight: tokens.layout.headerHeightMobile,
          paddingHorizontal: tokens.spacing.base,
          flexDirection: isRTL ? 'row-reverse' : 'row',
        },
        style,
      ]}
    >
      {/* Leading Section: Back Button */}
      <View style={styles.leading}>
        {shouldShowBack ? (
          <Pressable
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={t('الرجوع للخلف', 'Go back')}
            onPress={backHandler}
            style={styles.backButton}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Text style={styles.backIcon}>{isRTL ? '→' : '←'}</Text>
          </Pressable>
        ) : null}
      </View>

      {/* Center Section: Title */}
      <View style={styles.center}>
        <Text
          numberOfLines={1}
          style={[
            styles.title,
            {
              fontFamily: isRTL
                ? tokens.typography.fontFamily.arabic
                : tokens.typography.fontFamily.latin,
              fontSize: tokens.typography.fontSize.title3,
              color: tokens.colors.brand.contrastText,
            },
          ]}
        >
          {t(titleAr, titleEn)}
        </Text>
        {hasSubtitle ? (
          <Text
            numberOfLines={1}
            style={[
              styles.subtitle,
              {
                fontFamily: isRTL
                  ? tokens.typography.fontFamily.arabic
                  : tokens.typography.fontFamily.latin,
                fontSize: tokens.typography.fontSize.caption1,
                color: tokens.colors.brand.contrastText,
              },
            ]}
          >
            {t(subtitleAr ?? subtitleEn ?? '', subtitleEn ?? subtitleAr ?? '')}
          </Text>
        ) : null}
      </View>

      {/* Trailing Section: 911 Call Pill & Language Toggle */}
      <View style={[styles.trailing, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        {shouldShow911 && (
          <Pressable
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={t(
              'اتصال مباشر بطوارئ الدفاع المدني 911',
              'Call Civil Defense 911 emergency directly',
            )}
            onPress={handleCall911}
            style={[
              styles.call911Button,
              {
                backgroundColor: tokens.colors.emergency.base,
                borderRadius: tokens.radii.full,
                paddingHorizontal: tokens.spacing.sm,
              },
            ]}
          >
            <Text style={styles.call911Text}>📞 911</Text>
          </Pressable>
        )}

        {rightAction ? (
          <Pressable
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={t(rightAction.labelAr, rightAction.labelEn)}
            onPress={rightAction.onPress}
            style={[
              styles.langButton,
              {
                borderColor: tokens.colors.brand.primaryLight,
                borderRadius: tokens.radii.sm,
                marginStart: tokens.spacing.xs,
              },
            ]}
          >
            <Text style={styles.langText}>{t(rightAction.labelAr, rightAction.labelEn)}</Text>
          </Pressable>
        ) : null}

        {showLanguageToggle && !rightAction && (
          <Pressable
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={t('تغيير اللغة إلى الإنجليزية', 'Switch language to Arabic')}
            onPress={toggleLocale}
            style={[
              styles.langButton,
              {
                borderColor: tokens.colors.brand.primaryLight,
                borderRadius: tokens.radii.sm,
                marginStart: tokens.spacing.xs,
              },
            ]}
          >
            <Text style={styles.langText}>{locale === 'ar' ? 'EN' : 'عربي'}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  leading: {
    minWidth: 40,
    justifyContent: 'center',
  },
  backButton: {
    padding: 6,
  },
  backIcon: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontWeight: '600',
    textAlign: 'center',
  },
  subtitle: {
    opacity: 0.85,
    textAlign: 'center',
    marginTop: 2,
  },
  trailing: {
    alignItems: 'center',
  },
  call911Button: {
    paddingVertical: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  call911Text: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  langButton: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  langText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});
