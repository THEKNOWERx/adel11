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
import { callPhoneNumber } from '../src/services/phoneDialer';
import { EmergencyContactSchema } from '../src/validation/profileSchemas';
import type { EmergencyContact } from '@med-rescue/shared-types';

export default function EmergencyContactsScreen() {
  const { t, isRTL } = useTheme();

  const [contacts, setContacts] = useState<EmergencyContact[]>([
    {
      id: 'c-1',
      name: 'محمد علي (الأب)',
      relationship: 'والد / Father',
      phoneNumber: '0795551234',
      isPrimary: true,
    },
    {
      id: 'c-2',
      name: 'سارة أحمد (الزوجة)',
      relationship: 'زوجة / Spouse',
      phoneNumber: '0788884321',
      isPrimary: false,
    },
  ]);

  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleAddContact = () => {
    setFormError(null);

    const validation = EmergencyContactSchema.safeParse({
      name,
      relationship,
      phoneNumber,
      isPrimary,
    });

    if (!validation.success) {
      setFormError(validation.error.errors[0]?.message || 'بيانات غير صالحة');
      return;
    }

    const newContact: EmergencyContact = {
      id: `c-${Date.now()}`,
      name,
      relationship,
      phoneNumber,
      isPrimary,
    };

    setContacts((prev) => [newContact, ...prev]);
    setIsAdding(false);
    setName('');
    setRelationship('');
    setPhoneNumber('');
    setIsPrimary(false);
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      t('حذف جهة الاتصال', 'Delete Contact'),
      t(
        'هل أنت متأكد من رغبتك في حذف جهة الاتصال هذه؟',
        'Are you sure you want to delete this contact?',
      ),
      [
        { text: t('إلغاء', 'Cancel'), style: 'cancel' },
        {
          text: t('حذف', 'Delete'),
          style: 'destructive',
          onPress: () => setContacts((prev) => prev.filter((c) => c.id !== id)),
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />

      <AppHeader
        titleAr="جهات اتصال الطوارئ"
        titleEn="Emergency Contacts"
        subtitleAr="الأقارب وجهات الاتصال المعتمدة عند طلب النجدة"
        subtitleEn="Trusted Family & Emergency Contacts"
        onBack={() => router.back()}
        showCall911
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={[styles.heading, { textAlign: isRTL ? 'right' : 'left' }]}>
          {t(
            'سيتم إشعار جهات الاتصال الأساسية تلقائياً عند قيامك بإرسال طلب استغاثة SOS مؤكد.',
            'Primary contacts will be notified automatically upon a confirmed SOS dispatch.',
          )}
        </Text>

        {/* Add Contact Card / Form */}
        {isAdding ? (
          <View style={styles.addCard}>
            <Text style={styles.addCardTitle}>
              {t('إضافة جهة اتصال طوارئ جديدة', 'Add Emergency Contact')}
            </Text>

            {formError && <Text style={styles.errorText}>{formError}</Text>}

            <TextInput
              style={styles.input}
              placeholder={t('الاسم (مثال: والدتي، شقيقي)', 'Name (e.g. Mother, Brother)')}
              value={name}
              onChangeText={setName}
            />

            <TextInput
              style={styles.input}
              placeholder={t(
                'صلة القرابة (أب، أم، زوج، طبيب)',
                'Relationship (Father, Spouse, Doctor)',
              )}
              value={relationship}
              onChangeText={setRelationship}
            />

            <TextInput
              style={styles.input}
              placeholder="07XXXXXXXX"
              keyboardType="phone-pad"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
            />

            <TouchableOpacity style={styles.primaryToggle} onPress={() => setIsPrimary(!isPrimary)}>
              <View style={[styles.toggleBox, isPrimary && styles.toggleBoxActive]}>
                {isPrimary && <Text style={{ color: '#FFF', fontWeight: 'bold' }}>✓</Text>}
              </View>
              <Text style={styles.toggleLabel}>
                {t('تعيين كجهة اتصال طوارئ رئيسية', 'Set as Primary Emergency Contact')}
              </Text>
            </TouchableOpacity>

            <View style={styles.formBtnRow}>
              <PrimaryButton
                titleAr="حفظ جهة الاتصال"
                titleEn="Save Contact"
                onPress={handleAddContact}
              />
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setIsAdding(false)}>
                <Text style={styles.cancelBtnText}>{t('إلغاء', 'Cancel')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity style={styles.openAddBtn} onPress={() => setIsAdding(true)}>
            <Text style={styles.openAddBtnText}>
              + {t('إضافة جهة اتصال جديدة', 'Add New Emergency Contact')}
            </Text>
          </TouchableOpacity>
        )}

        {/* Existing Contacts List */}
        <View style={styles.contactsList}>
          {contacts.map((contact) => (
            <View key={contact.id} style={styles.contactCard}>
              <View style={styles.contactInfo}>
                <View style={styles.nameRow}>
                  <Text style={styles.contactName}>{contact.name}</Text>
                  {contact.isPrimary && (
                    <View style={styles.primaryBadge}>
                      <Text style={styles.primaryBadgeText}>{t('رئيسي', 'Primary')}</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.contactRel}>{contact.relationship}</Text>
                <Text style={styles.contactPhone}>{contact.phoneNumber}</Text>
              </View>

              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={styles.callCircle}
                  onPress={() => callPhoneNumber(contact.phoneNumber)}
                >
                  <Text style={{ fontSize: 18 }}>📞</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteCircle}
                  onPress={() => handleDelete(contact.id)}
                >
                  <Text style={{ fontSize: 16 }}>🗑️</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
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
  heading: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 16,
    lineHeight: 18,
  },
  openAddBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#0D9488',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 20,
  },
  openAddBtnText: {
    color: '#0D9488',
    fontWeight: '700',
    fontSize: 15,
  },
  addCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  addCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0A2540',
    marginBottom: 14,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 14,
    marginBottom: 10,
    fontSize: 14,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    marginBottom: 8,
    fontWeight: '600',
  },
  primaryToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 10,
  },
  toggleBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#0A2540',
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleBoxActive: {
    backgroundColor: '#0D9488',
    borderColor: '#0D9488',
  },
  toggleLabel: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '600',
  },
  formBtnRow: {
    marginTop: 12,
    gap: 8,
  },
  cancelBtn: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: '#64748B',
    fontWeight: '600',
    fontSize: 14,
  },
  contactsList: {
    gap: 12,
  },
  contactCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  contactInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0A2540',
  },
  primaryBadge: {
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  primaryBadgeText: {
    color: '#0F766E',
    fontWeight: '700',
    fontSize: 11,
  },
  contactRel: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 4,
  },
  contactPhone: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  callCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ECFDF5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
