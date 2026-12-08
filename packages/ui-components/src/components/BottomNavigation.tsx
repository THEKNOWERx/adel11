import React from 'react';
import { View, Text, Pressable, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface TabItem {
  id: string;
  titleAr?: string;
  titleEn?: string;
  labelAr?: string;
  labelEn?: string;
  icon?: string;
  iconName?: string;
  isEmergencyCenter?: boolean;
  isEmergencySos?: boolean;
}

export interface BottomNavigationProps {
  currentRoute?: string;
  activeTabId?: string;
  onRouteChange?: (route: string) => void;
  onSelectTab?: (route: string) => void;
  onSosPress?: () => void;
  items?: TabItem[];
  isResponder?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  currentRoute,
  activeTabId,
  onRouteChange,
  onSelectTab,
  onSosPress,
  items,
  isResponder = false,
  style,
}) => {
  const { tokens, t, isRTL } = useTheme();

  const handleRouteChange = (route: string) => {
    if (onRouteChange) {
      onRouteChange(route);
    } else if (onSelectTab) {
      onSelectTab(route);
    }
  };

  const handleSosPress = () => {
    if (onSosPress) {
      onSosPress();
    } else if (onSelectTab) {
      onSelectTab('emergency');
    } else if (onRouteChange) {
      onRouteChange('emergency');
    }
  };

  const activeId = currentRoute || activeTabId || 'home';

  const defaultCitizenTabs: TabItem[] = [
    { id: 'home', titleAr: 'الرئيسية', titleEn: 'Home', icon: '🏠' },
    { id: 'map', titleAr: 'خريطة الطوارئ', titleEn: 'Medical Map', icon: '📍' },
    { id: 'emergency', titleAr: 'S O S', titleEn: 'S O S', icon: '🚨', isEmergencyCenter: true },
    { id: 'firstAid', titleAr: 'الإسعافات', titleEn: 'First Aid', icon: '🩹' },
    { id: 'profile', titleAr: 'الملف الطبي', titleEn: 'Medical ID', icon: '👤' },
  ];

  const defaultResponderTabs: TabItem[] = [
    { id: 'dashboard', titleAr: 'لوحة القيادة', titleEn: 'Dashboard', icon: '📋' },
    { id: 'incidents', titleAr: 'البلاغات', titleEn: 'Incidents', icon: '⚡' },
    {
      id: 'emergency',
      titleAr: 'طوارئ 911',
      titleEn: 'Call 911',
      icon: '🚨',
      isEmergencyCenter: true,
    },
    { id: 'navigation', titleAr: 'الملاحة', titleEn: 'Navigation', icon: '🧭' },
    { id: 'history', titleAr: 'السجل', titleEn: 'History', icon: '📑' },
  ];

  const baseTabs =
    items && items.length > 0
      ? items.map((item) => ({
          ...item,
          titleAr: item.titleAr || item.labelAr || '',
          titleEn: item.titleEn || item.labelEn || '',
          icon:
            item.icon ||
            (item.iconName === 'home'
              ? '🏠'
              : item.iconName === 'alert'
                ? '🚨'
                : item.iconName === 'map'
                  ? '📍'
                  : item.iconName === 'heart'
                    ? '🩹'
                    : '👤'),
          isEmergencyCenter: item.isEmergencyCenter || item.isEmergencySos || false,
        }))
      : isResponder
        ? defaultResponderTabs
        : defaultCitizenTabs;

  // If RTL, display tabs in reading order: first tab on the right
  const displayTabs = isRTL ? [...baseTabs].reverse() : baseTabs;

  const barHeight =
    (tokens as any)?.navigation?.bottomBarHeight ||
    (tokens as any)?.layout?.bottomBarHeightMobile ||
    64;

  return (
    <View
      style={[
        styles.container,
        {
          height: barHeight,
          backgroundColor: tokens.colors.surface.card,
          borderTopColor: tokens.colors.surface.border,
        },
        style,
      ]}
      accessibilityRole="tablist"
    >
      {displayTabs.map((tab) => {
        const isActive = activeId === tab.id;

        if (tab.isEmergencyCenter) {
          return (
            <View key={tab.id} style={styles.centerContainer}>
              <Pressable
                accessible={true}
                accessibilityRole="tab"
                accessibilityLabel={t('زر طلب النجدة الفوري SOS', 'Emergency SOS dispatch trigger')}
                accessibilityState={{ selected: isActive }}
                onPress={handleSosPress}
                style={[
                  styles.centerButton,
                  {
                    backgroundColor: tokens.colors.emergency.base,
                    borderRadius: tokens.radii.full,
                    shadowColor: tokens.colors.emergency.base,
                  },
                ]}
              >
                <Text style={styles.centerIcon}>{tab.icon}</Text>
                <Text style={styles.centerText}>{tab.titleAr}</Text>
              </Pressable>
            </View>
          );
        }

        return (
          <Pressable
            key={tab.id}
            accessible={true}
            accessibilityRole="tab"
            accessibilityLabel={t(tab.titleAr || '', tab.titleEn || '')}
            accessibilityState={{ selected: isActive }}
            onPress={() => handleRouteChange(tab.id)}
            style={styles.tabItem}
          >
            <Text style={styles.tabIcon}>{tab.icon}</Text>
            <Text
              style={[
                styles.tabLabel,
                {
                  color: isActive ? tokens.colors.brand.primary : tokens.colors.neutral[400],
                  fontWeight: isActive
                    ? tokens.typography.fontWeight.bold
                    : tokens.typography.fontWeight.medium,
                  fontFamily: isRTL
                    ? tokens.typography.fontFamily.arabic
                    : tokens.typography.fontFamily.latin,
                  fontSize: tokens.typography.fontSize.caption2,
                },
              ]}
              numberOfLines={1}
            >
              {t(tab.titleAr || '', tab.titleEn || '')}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    paddingBottom: 4,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  tabIcon: {
    fontSize: 20,
    marginBottom: 2,
  },
  tabLabel: {
    textAlign: 'center',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerButton: {
    width: 58,
    height: 58,
    top: -14,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  centerIcon: {
    fontSize: 22,
  },
  centerText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    marginTop: 1,
  },
});
