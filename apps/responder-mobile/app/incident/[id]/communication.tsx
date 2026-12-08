import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  useTheme,
  AppHeader,
  PrimaryButton,
  SearchInput,
  NetworkStatusIndicator,
} from '@med-rescue/ui-components';
import {
  SAMPLE_ASSIGNED_INCIDENTS,
  SAMPLE_INCIDENT_NOTES,
} from '../../../src/data/responderDispatches';
import { ResponderIncidentService } from '../../../src/services/responderIncidentService';
import type { IncidentNote } from '@med-rescue/shared-types';

const QUICK_CHIPS = [
  'تم تطبيق جهاز الصدمات الآلي AED',
  'المصاب واعي ويتنفس بانتظام',
  'نزيف تم إيقافه بواسطة ضاغط شرياني',
  'طلب دعم سيارة إسعاف متقدمة (ALS)',
  'جاري التحويل لقسم الطوارئ',
];

export default function IncidentCommunicationScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, isRTL, toggleLocale } = useTheme();

  const foundIncident =
    SAMPLE_ASSIGNED_INCIDENTS.find((i) => i.id === id) || SAMPLE_ASSIGNED_INCIDENTS[0]!;
  const initialNotes =
    (id && SAMPLE_INCIDENT_NOTES[id]) || SAMPLE_INCIDENT_NOTES['inc-amman-101'] || [];

  const [notes, setNotes] = useState<IncidentNote[]>(initialNotes);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleSendNote = async (textToSend?: string) => {
    const content = textToSend || inputText;
    if (!content.trim()) return;

    setIsSending(true);
    try {
      const res = await ResponderIncidentService.submitIncidentNote(
        foundIncident.id,
        'OPERATIONAL',
        content,
      );
      if (res.success && res.note) {
        setNotes((prev) => [res.note!, ...prev]);
        setInputText('');
      }
    } finally {
      setIsSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />
      <AppHeader
        titleAr="سجل التواصل والملاحظات الميدانية"
        titleEn="Dispatch Communication Log"
        subtitleAr={`تنسيق العمليات لبلاغ ${foundIncident.incidentNumber}`}
        subtitleEn={`Operational Coordination ${foundIncident.incidentNumber}`}
        showBack
        onBackPress={() => router.back()}
        showCall911
        rightAction={{
          labelAr: 'English',
          labelEn: 'عربي',
          onPress: toggleLocale,
        }}
      />
      <NetworkStatusIndicator isOffline={false} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { direction: isRTL ? 'rtl' : 'ltr' }]}
        >
          {/* Privacy Disclaimer Banner */}
          <View style={styles.privacyBanner}>
            <Text style={styles.privacyBannerText}>
              {t(
                '🔒 حماية البيانات الطبية: هذا السجل مخصص للتنسيق اللوجستي والإسعافي الميداني. يمنع تدوين السجلات الطبية الشخصية للمصاب خارج البروتوكول المعتمد.',
                '🔒 Medical Privacy: Restricted to operational dispatch coordination. Strictly zero private diagnosis leak.',
              )}
            </Text>
          </View>

          {/* Quick Pre-formatted Action Chips */}
          <Text style={styles.sectionTitle}>
            {t('تحديثات سريعة بنقرة واحدة', 'Quick Operational Chips')}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
            {QUICK_CHIPS.map((chip, idx) => (
              <TouchableOpacity key={idx} style={styles.chip} onPress={() => handleSendNote(chip)}>
                <Text style={styles.chipText}>{chip}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Input Box */}
          <View style={styles.inputContainer}>
            <SearchInput
              value={inputText}
              onChangeText={setInputText}
              placeholderAr={'اكتب ملاحظة عملياتية لغرفة القيادة...'}
              placeholderEn={'Type operational note to dispatch...'}
              style={styles.textInput}
            />
            <View style={{ marginTop: 8 }}>
              <PrimaryButton
                titleAr="إرسال الملاحظة لغرفة العمليات"
                titleEn="Send Note to Dispatch"
                onPress={() => handleSendNote()}
                isLoading={isSending}
                disabled={isSending || !inputText.trim()}
              />
            </View>
          </View>

          {/* Timeline of Notes */}
          <Text style={[styles.sectionTitle, { marginTop: 20 }]}>
            {t('سجل التدوينات والبرقيات الإسعافية', 'Dispatch Messages & Timeline')}
          </Text>

          <View style={{ gap: 12 }}>
            {notes.map((item) => {
              const isDispatcher =
                item.noteType === 'DISPATCHER_LOG' || item.authorRole === 'dispatcher';
              return (
                <View
                  key={item.id}
                  style={[
                    styles.noteCard,
                    isDispatcher ? styles.dispatcherNoteCard : styles.responderNoteCard,
                  ]}
                >
                  <View style={styles.noteHeader}>
                    <Text style={styles.authorName}>
                      {isDispatcher ? '🚨 غرفة القيادة والسيطرة 911' : '🚑 المسعف الميداني'}
                    </Text>
                    <Text style={styles.noteTime}>
                      {new Date(item.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>
                  <Text style={styles.noteContent}>{item.content}</Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A192F',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  privacyBanner: {
    backgroundColor: 'rgba(30, 41, 59, 0.7)',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 16,
  },
  privacyBannerText: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 16,
  },
  sectionTitle: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  chipScroll: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  chip: {
    backgroundColor: '#132238',
    borderColor: '#38BDF8',
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
  },
  chipText: {
    color: '#38BDF8',
    fontSize: 12,
    fontWeight: '600',
  },
  inputContainer: {
    backgroundColor: '#132238',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  textInput: {
    backgroundColor: '#0B1524',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    color: '#FFFFFF',
    padding: 10,
  },
  noteCard: {
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
  },
  dispatcherNoteCard: {
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
    borderColor: '#38BDF8',
  },
  responderNoteCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderColor: '#10B981',
  },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  authorName: {
    color: '#F1F5F9',
    fontSize: 13,
    fontWeight: '700',
  },
  noteTime: {
    color: '#64748B',
    fontSize: 11,
  },
  noteContent: {
    color: '#E2E8F0',
    fontSize: 13,
    lineHeight: 18,
  },
});
