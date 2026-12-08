import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { useTheme, AppHeader, PrimaryButton } from '@med-rescue/ui-components';
import { PrivacyPreferencesSchema } from '../src/validation/profileSchemas';

export default function PrivacySettingsScreen() {
  const { t, isRTL } = useTheme();

  const [shareLocation, setShareLocation] = useState(true);
  const [allowAnalytics, setAllowAnalytics] = useState(false);
  const [allowSms, setAllowSms] = useState(true);
  const [emergencyDisclosure, setEmergencyDisclosure] = useState(true);

  const handleSave = () => {
    const validation = PrivacyPreferencesSchema.safeParse({
      shareLocationDuringEmergency: shareLocation,
      allowDiagnosticAnalytics: allowAnalytics,
      allowSmsNotifications: allowSms,
      emergencyDataDisclosureConsent: emergencyDisclosure,
    });

    if (!validation.success) {
      Alert.alert(t('خطأ', 'Error'), validation.error.errors[0]?.message);
      return;
    }

    Alert.alert(
      t('تم حفظ تفضيلات الخصوصية', 'Privacy Preferences Saved'),
      t(
        'تم تحديث إعدادات الخصوصية وحماية البيانات الطبية بنجاح وفقاً لقانون حماية البيانات الشخصية الأردني.',
        'Privacy settings updated successfully in compliance with Jordan Personal Data Protection Law.',
      ),
    );
  };

  const handleExportData = () => {
    Alert.alert(
      t('طلب تصدير البيانات الطبية', 'Export Medical Data'),
      t(
        'سيتم إعداد ملف مشفر ببياناتك الصحية وحسابك وإرساله عبر رسالة نصية موثقة.',
        'An encrypted archive of your health and account records will be prepared for export.',
      ),
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      t('طلب حذف الحساب والبيانات', 'Request Account & Data Deletion'),
      t(
        'وفقاً للقوانين الطبية الأردنية، سيتم حذف بيانات حسابك والاحتفاظ بسجلات الطوارئ التاريخية المشفرة لأغراض التدقيق القانوني فقط.',
        'Your profile will be removed. Historical incident audit logs will be cryptographically pseudonymized as mandated by Jordanian law.',
      ),
      [
        { text: t('إلغاء', 'Cancel'), style: 'cancel' },
        { text: t('تأكيد الحذف', 'Confirm Deletion'), style: 'destructive' },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />

      <AppHeader
        titleAr="إعدادات الخصوصية وحماية البيانات"
        titleEn="Privacy & Data Protection"
        subtitleAr="الامتثال لقانون حماية البيانات الشخصية الأردني"
        subtitleEn="Jordan Personal Data Protection Law (PDPL)"
        onBack={() => router.back()}
        showCall911
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Intro Card */}
        <View style={styles.introCard}>
          <Text style={styles.introTitle}>
            🛡️ {t('خصوصيتك الطبية محمية ومقدسة', 'Your Medical Privacy is Paramount')}
          </Text>
          <Text style={styles.introText}>
            {t(
              'لا نقوم ببيع أو مشاركة بياناتك مع أي طرف تجاري. يتم استخدام بيانات الموقع والهوية الطبية حصرياً لتوجيه سيارات الإسعاف أثناء الاستجابة الطارئة.',
              'Your location and health data are strictly used to coordinate emergency medical dispatches, never shared with commercial entities.',
            )}
          </Text>
        </View>

        {/* Setting Items */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>
            {t('أذونات مشاركة الموقع والطوارئ', 'Location & Emergency Sharing')}
          </Text>

          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: isRTL ? 0 : 12, paddingLeft: isRTL ? 12 : 0 }}>
              <Text style={styles.switchTitle}>
                {t(
                  'مشاركة الموقع الجغرافي أثناء استغاثة SOS فقط',
                  'GPS Sharing Strictly During SOS',
                )}
              </Text>
              <Text style={styles.switchSubtitle}>
                {t(
                  'يتم إرسال إحداثيات GPS حصرياً عند الضغط على زر SOS لتوجيه أقرب فريق إسعاف.',
                  'Transmits GPS telemetry only when SOS is actively held to guide responders.',
                )}
              </Text>
            </View>
            <Switch
              value={shareLocation}
              onValueChange={setShareLocation}
              trackColor={{ false: '#CBD5E1', true: '#0D9488' }}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: isRTL ? 0 : 12, paddingLeft: isRTL ? 12 : 0 }}>
              <Text style={styles.switchTitle}>
                {t(
                  'إظهار الهوية الطبية لطواقم الإسعاف المعتمدة',
                  'Disclose Medical ID to Licensed Responders',
                )}
              </Text>
              <Text style={styles.switchSubtitle}>
                {t(
                  'تزويد المسعف المرخص بفصيلة دمك والحساسية والأمراض المزمنة عند استقبال البلاغ.',
                  'Displays blood type and allergies to verified paramedics upon incident assignment.',
                )}
              </Text>
            </View>
            <Switch
              value={emergencyDisclosure}
              onValueChange={setEmergencyDisclosure}
              trackColor={{ false: '#CBD5E1', true: '#0D9488' }}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: isRTL ? 0 : 12, paddingLeft: isRTL ? 12 : 0 }}>
              <Text style={styles.switchTitle}>
                {t('إشعارات الرسائل القصيرة (SMS) للطوارئ', 'SMS Emergency Dispatch Alerts')}
              </Text>
              <Text style={styles.switchSubtitle}>
                {t(
                  'استلام تنبيهات الدفاع المدني والرسائل المباشرة عبر شبكات زين وأورنج وأمنية.',
                  'Receive critical civil defense broadcast SMS on Zain, Orange, and Umniah networks.',
                )}
              </Text>
            </View>
            <Switch
              value={allowSms}
              onValueChange={setAllowSms}
              trackColor={{ false: '#CBD5E1', true: '#0D9488' }}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: isRTL ? 0 : 12, paddingLeft: isRTL ? 12 : 0 }}>
              <Text style={styles.switchTitle}>
                {t('المساهمة في البيانات التشخيصية غير المعرفة', 'Anonymous Diagnostic Analytics')}
              </Text>
              <Text style={styles.switchSubtitle}>
                {t(
                  'بيانات أداء المنصة المجهولة تماماً لتحسين أوقات استجابة الإسعاف في الأردن.',
                  'De-identified system telemetry used to optimize national response times.',
                )}
              </Text>
            </View>
            <Switch
              value={allowAnalytics}
              onValueChange={setAllowAnalytics}
              trackColor={{ false: '#CBD5E1', true: '#0D9488' }}
            />
          </View>
        </View>

        {/* Data Subject Rights (Jordan PDPL) */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>
            {t('حقوقك الرقمية في بياناتك الشخصية', 'Data Subject Rights')}
          </Text>

          <TouchableOpacity style={styles.dataRightItem} onPress={handleExportData}>
            <Text style={styles.dataRightIcon}>📥</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.dataRightTitle}>
                {t('تصدير نسخة من بياناتي الطبية', 'Export Copy of My Data')}
              </Text>
              <Text style={styles.dataRightSubtitle}>
                {t(
                  'تنزيل ملف مشفر يحوي كافة السجلات والتفضيلات',
                  'Download encrypted JSON archive',
                )}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.dataRightItem} onPress={handleDeleteAccount}>
            <Text style={styles.dataRightIcon}>🗑️</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.dataRightTitle, { color: '#DC2626' }]}>
                {t('طلب حذف الحساب ومسح البيانات', 'Request Account & Data Deletion')}
              </Text>
              <Text style={styles.dataRightSubtitle}>
                {t(
                  'إنهاء الحساب وإخفاء الهوية وفقاً للأنظمة القانونية الأردنية',
                  'Pseudonymize records per Jordanian retention regulations',
                )}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Save Preferences Button */}
        <View style={styles.saveSection}>
          <PrimaryButton titleAr="حفظ التفضيلات" titleEn="Save Preferences" onPress={handleSave} />
        </View>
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
  introCard: {
    backgroundColor: '#ECFDF5',
    padding: 16,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  introTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#065F46',
    marginBottom: 6,
  },
  introText: {
    fontSize: 13,
    color: '#047857',
    lineHeight: 18,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardHeader: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0A2540',
    marginBottom: 14,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  switchSubtitle: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 8,
  },
  dataRightItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  dataRightIcon: {
    fontSize: 22,
  },
  dataRightTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0A2540',
    marginBottom: 2,
  },
  dataRightSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  saveSection: {
    marginTop: 8,
  },
});
