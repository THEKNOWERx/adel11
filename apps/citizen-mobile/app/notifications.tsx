import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView, StatusBar } from 'react-native';
import { router } from 'expo-router';
import { useTheme, AppHeader } from '@med-rescue/ui-components';

interface NotificationItem {
  id: string;
  type: 'CIVIL_DEFENSE' | 'INCIDENT_UPDATE' | 'HEALTH_ADVISORY';
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  timestamp: string;
  isRead: boolean;
}

export default function NotificationsScreen() {
  const { t } = useTheme();

  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'notif-1',
      type: 'CIVIL_DEFENSE',
      titleAr: 'تنبيه دفاع مدني: منخفض جوي وسيول',
      titleEn: 'Civil Defense Alert: Heavy Rain & Flash Floods',
      bodyAr:
        'تهيب مديرية الأمن العام / الدفاع المدني بالمواطنين تجنب مجاري السيول والأودية في كافة المحافظات.',
      bodyEn:
        'Public Security / Civil Defense urges citizens to avoid flood channels and valleys across all governorates.',
      timestamp: 'منذ ساعتين / 2h ago',
      isRead: false,
    },
    {
      id: 'notif-2',
      type: 'HEALTH_ADVISORY',
      titleAr: 'تحديث جاهزية أقسام الطوارئ',
      titleEn: 'Emergency Department Readiness Update',
      bodyAr:
        'أقسام الطوارئ في مستشفيات البشير والجامعة الأردنية وحمزة تعمل بكامل طاقتها الاستيعابية.',
      bodyEn:
        'Emergency departments at Al-Bashir, JUH, and Prince Hamzah operating at full 24/7 readiness.',
      timestamp: 'منذ يوم / 1d ago',
      isRead: true,
    },
  ]);

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />

      <AppHeader
        titleAr="الإشعارات والإنذارات"
        titleEn="Alerts & Notifications"
        subtitleAr="تنبيهات الدفاع المدني والخدمات الإسعافية"
        subtitleEn="Civil Defense Alerts & Dispatch Updates"
        onBack={() => router.back()}
        showCall911
        rightAction={{
          labelAr: 'قراءة الكل',
          labelEn: 'Mark all read',
          onPress: markAllRead,
        }}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {notifications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🔔</Text>
            <Text style={styles.emptyTitle}>
              {t('لا توجد إشعارات جديدة', 'No notifications at this time')}
            </Text>
          </View>
        ) : (
          notifications.map((item) => (
            <View key={item.id} style={[styles.notifCard, !item.isRead && styles.unreadCard]}>
              <View style={styles.iconCircle}>
                <Text style={{ fontSize: 20 }}>
                  {item.type === 'CIVIL_DEFENSE'
                    ? '🚨'
                    : item.type === 'HEALTH_ADVISORY'
                      ? '🏥'
                      : '📋'}
                </Text>
              </View>

              <View style={styles.textContainer}>
                <View style={styles.headerRow}>
                  <Text style={styles.title}>{t(item.titleAr, item.titleEn)}</Text>
                  {!item.isRead && <View style={styles.unreadDot} />}
                </View>

                <Text style={styles.body}>{t(item.bodyAr, item.bodyEn)}</Text>
                <Text style={styles.time}>{item.timestamp}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A2540',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    backgroundColor: '#F8FAFC',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    color: '#64748B',
    fontWeight: '600',
  },
  notifCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    gap: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  unreadCard: {
    borderColor: '#0D9488',
    backgroundColor: '#F0FDFA',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0A2540',
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#0D9488',
    marginLeft: 6,
  },
  body: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
    marginBottom: 8,
  },
  time: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '500',
  },
});
