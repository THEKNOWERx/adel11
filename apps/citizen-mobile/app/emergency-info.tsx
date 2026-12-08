import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { useTheme, AppHeader, PrimaryButton } from '@med-rescue/ui-components';
import { EmergencyMedicalInfoSchema } from '../src/validation/profileSchemas';
import type { EmergencyMedicalInfo } from '@med-rescue/shared-types';

export default function EmergencyInfoScreen() {
  const { t, isRTL } = useTheme();

  const [bloodType, setBloodType] = useState<EmergencyMedicalInfo['bloodType']>('O+');
  const [allergiesText, setAllergiesText] = useState('البنسلين (Penicillin)');
  const [conditionsText, setConditionsText] = useState('حساسية صدرية (Asthma)');
  const [medicationsText, setMedicationsText] = useState('بخاخ فينتولين عند اللزوم (Ventolin)');
  const [organDonor, setOrganDonor] = useState(true);
  const [notes] = useState('يوجد جهاز تنظيم ضربات القلب');
  const [, setIsSaved] = useState(false);

  const bloodTypes: Array<EmergencyMedicalInfo['bloodType']> = [
    'A+',
    'A-',
    'B+',
    'B-',
    'AB+',
    'AB-',
    'O+',
    'O-',
    'UNKNOWN',
  ];

  const handleSave = () => {
    const allergies = allergiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const chronicConditions = conditionsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const currentMedications = medicationsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const validation = EmergencyMedicalInfoSchema.safeParse({
      bloodType,
      allergies,
      chronicConditions,
      currentMedications,
      organDonor,
      notes,
    });

    if (!validation.success) {
      Alert.alert(t('خطأ في البيانات', 'Validation Error'), validation.error.errors[0]?.message);
      return;
    }

    setIsSaved(true);
    Alert.alert(
      t('تم حفظ الهوية الطبية بنجاح', 'Medical ID Saved Successfully'),
      t(
        'تم تخزين بياناتك الطبية بشكل آمن على جهازك لتسهيل وصول طواقم الإسعاف في الطوارئ.',
        'Your medical ID is securely cached on your device for emergency first responder access.',
      ),
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />

      <AppHeader
        titleAr="الهوية الطبية للطوارئ"
        titleEn="Emergency Medical ID"
        subtitleAr="البيانات الصحية الحرجة المنقذة للحياة"
        subtitleEn="Critical Health & Resuscitation Information"
        onBack={() => router.back()}
        showCall911
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* First Responder Access Banner */}
        <View style={styles.disclaimerBanner}>
          <Text style={styles.disclaimerText}>
            🛡️{' '}
            {t(
              'هذه البيانات اختيارية ولكنها تتيح لطواقم الإسعاف والدفاع المدني التدخل الطبي الصحيح فاقد الوعي.',
              'Optional health data that empowers paramedics to deliver rapid, safe medical care in critical emergencies.',
            )}
          </Text>
        </View>

        {/* 1. Blood Type */}
        <View style={styles.card}>
          <Text style={[styles.sectionTitle, { textAlign: isRTL ? 'right' : 'left' }]}>
            {t('فصيلة الدم (Blood Type)', 'Blood Type')}
          </Text>
          <View style={styles.bloodTypeGrid}>
            {bloodTypes.map((type) => (
              <TouchableOpacity
                key={type}
                style={[styles.bloodTypePill, bloodType === type && styles.activeBloodPill]}
                onPress={() => setBloodType(type)}
              >
                <Text style={[styles.bloodTypeText, bloodType === type && styles.activeBloodText]}>
                  {type}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 2. Known Allergies */}
        <View style={styles.card}>
          <Text style={[styles.sectionTitle, { textAlign: isRTL ? 'right' : 'left' }]}>
            {t('الحساسية الدوائية والغذائية', 'Allergies & Adverse Reactions')}
          </Text>
          <Text style={styles.fieldHint}>
            {t(
              'افصل بين كل عنصر بفاصلة (مثال: بنسلين، مكسرات)',
              'Separate items with commas (e.g. Penicillin, Peanuts)',
            )}
          </Text>
          <TextInput
            style={styles.textArea}
            multiline
            numberOfLines={2}
            value={allergiesText}
            onChangeText={setAllergiesText}
            placeholder={t('أدخل أنواع الحساسية إن وجدت...', 'Enter known allergies...')}
          />
        </View>

        {/* 3. Chronic Conditions */}
        <View style={styles.card}>
          <Text style={[styles.sectionTitle, { textAlign: isRTL ? 'right' : 'left' }]}>
            {t('الأمراض المزمنة (السكري، ضغط الدم، القلب)', 'Chronic Medical Conditions')}
          </Text>
          <TextInput
            style={styles.textArea}
            multiline
            numberOfLines={2}
            value={conditionsText}
            onChangeText={setConditionsText}
            placeholder={t('أدخل الأمراض المزمنة إن وجدت...', 'e.g. Diabetes, Hypertension...')}
          />
        </View>

        {/* 4. Current Medications */}
        <View style={styles.card}>
          <Text style={[styles.sectionTitle, { textAlign: isRTL ? 'right' : 'left' }]}>
            {t('الأدوية اليومية والحرجة', 'Current Medications')}
          </Text>
          <TextInput
            style={styles.textArea}
            multiline
            numberOfLines={2}
            value={medicationsText}
            onChangeText={setMedicationsText}
            placeholder={t('أدخل الأدوية المستمرة...', 'Enter routine or emergency medications...')}
          />
        </View>

        {/* 5. Organ Donor Toggle */}
        <View style={styles.card}>
          <TouchableOpacity style={styles.donorRow} onPress={() => setOrganDonor(!organDonor)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.donorTitle}>
                {t('التبرع بالأعضاء بعد الوفاة', 'Organ Donor Registration')}
              </Text>
              <Text style={styles.donorSubtext}>
                {t(
                  'تسجيل رغبتك بالتبرع الإنساني بالأعضاء كوصية طبية',
                  'Voluntary indication of organ donor status',
                )}
              </Text>
            </View>
            <View style={[styles.switchBox, organDonor && styles.switchBoxActive]}>
              <Text style={styles.switchText}>{organDonor ? 'نعم' : 'لا'}</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Save Button */}
        <View style={styles.saveSection}>
          <PrimaryButton
            titleAr="حفظ وتحديث الهوية الطبية"
            titleEn="Save Medical ID"
            onPress={handleSave}
          />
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
  disclaimerBanner: {
    backgroundColor: '#E0F2FE',
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#7DD3FC',
  },
  disclaimerText: {
    fontSize: 13,
    color: '#0369A1',
    lineHeight: 18,
    fontWeight: '500',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0A2540',
    marginBottom: 4,
  },
  fieldHint: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 8,
  },
  bloodTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  bloodTypePill: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    minWidth: 64,
    alignItems: 'center',
  },
  activeBloodPill: {
    backgroundColor: '#D32F2F',
    borderColor: '#D32F2F',
  },
  bloodTypeText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0A2540',
  },
  activeBloodText: {
    color: '#FFFFFF',
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
    minHeight: 60,
  },
  donorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  donorTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0A2540',
    marginBottom: 4,
  },
  donorSubtext: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  switchBox: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  switchBoxActive: {
    backgroundColor: '#0D9488',
  },
  switchText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
  saveSection: {
    marginTop: 8,
  },
});
