import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  useTheme,
  AppHeader,
  PrimaryButton,
  StatusBadge,
  SearchInput,
  NetworkStatusIndicator,
  ConfirmationDialog,
} from '@med-rescue/ui-components';
import { SAMPLE_ASSIGNED_INCIDENTS } from '../../../src/data/responderDispatches';
import {
  ResponderIncidentService,
  PERMITTED_RESPONDER_TRANSITIONS,
} from '../../../src/services/responderIncidentService';
import type { IncidentOperationalStatus } from '@med-rescue/shared-types';

export default function IncidentStatusUpdateScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, isRTL, toggleLocale } = useTheme();

  const foundIncident =
    SAMPLE_ASSIGNED_INCIDENTS.find((i) => i.id === id) || SAMPLE_ASSIGNED_INCIDENTS[0]!;
  const [incident, setIncident] = useState(foundIncident);

  const currentStatus = incident.status as IncidentOperationalStatus;
  const permittedNext = PERMITTED_RESPONDER_TRANSITIONS[currentStatus] || [];

  const [selectedStatus, setSelectedStatus] = useState<IncidentOperationalStatus | null>(
    permittedNext[0] || null,
  );
  const [transitionNotes, setTransitionNotes] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const STATUS_DETAILS: Record<
    IncidentOperationalStatus,
    { labelAr: string; labelEn: string; descAr: string; descEn: string }
  > = {
    SUBMITTED: {
      labelAr: 'مُقدّم',
      labelEn: 'Submitted',
      descAr: 'تم استلام البلاغ',
      descEn: 'Received',
    },
    PENDING_REVIEW: {
      labelAr: 'قيد المراجعة',
      labelEn: 'Pending',
      descAr: 'بانتظار فرز غرفة العمليات',
      descEn: 'Pending intake',
    },
    UNDER_REVIEW: {
      labelAr: 'قيد التدقيق',
      labelEn: 'Reviewing',
      descAr: 'فرز أولوية الحالة',
      descEn: 'Triage review',
    },
    APPROVED: {
      labelAr: 'معتمد',
      labelEn: 'Approved',
      descAr: 'جاهز للإسناد',
      descEn: 'Ready for assignment',
    },
    ASSIGNED: {
      labelAr: 'مسند',
      labelEn: 'Assigned',
      descAr: 'مسند لوحدتك بانتظار القبول',
      descEn: 'Awaiting acceptance',
    },
    ACCEPTED: {
      labelAr: 'مقبول',
      labelEn: 'Accepted',
      descAr: 'تم قبول المهمة والاستعداد للانطلاق',
      descEn: 'Accepted mission',
    },
    EN_ROUTE: {
      labelAr: 'في الطريق',
      labelEn: 'En Route',
      descAr: 'المسعف في طريقه للموقع مع تشغيل التتبع',
      descEn: 'Moving to scene',
    },
    ARRIVED: {
      labelAr: 'وصل للموقع',
      labelEn: 'Arrived',
      descAr: 'وصل المسعف إلى مكان المصاب',
      descEn: 'On scene',
    },
    IN_PROGRESS: {
      labelAr: 'قيد الإسعاف',
      labelEn: 'In Progress',
      descAr: 'جاري تقديم الإسعافات الأولية والتثبيت',
      descEn: 'Active intervention',
    },
    COMPLETED: {
      labelAr: 'مكتمل',
      labelEn: 'Completed',
      descAr: 'تم تسليم المصاب أو إنهاء البلاغ بنجاح',
      descEn: 'Mission finished',
    },
    REJECTED: {
      labelAr: 'مرفوض',
      labelEn: 'Rejected',
      descAr: 'مرفوض من غرفة العمليات',
      descEn: 'Rejected',
    },
    CANCELLED: {
      labelAr: 'ملغي',
      labelEn: 'Cancelled',
      descAr: 'تم إلغاء المهمة مع توثيق السبب',
      descEn: 'Cancelled',
    },
  };

  const handleApplyTransition = async () => {
    if (!selectedStatus) return;

    if (selectedStatus === 'COMPLETED' || selectedStatus === 'CANCELLED') {
      setShowConfirmModal(true);
      return;
    }

    await executeTransition();
  };

  const executeTransition = async () => {
    if (!selectedStatus) return;
    setShowConfirmModal(false);
    setIsUpdating(true);

    try {
      const res = await ResponderIncidentService.transitionIncidentStatus(
        incident,
        selectedStatus,
        { notes: transitionNotes },
      );

      if (res.success && res.incident) {
        setIncident(res.incident);
        Alert.alert(
          t('تم تحديث حالة البلاغ بنجاح', 'Status Updated Successfully'),
          t(`أصبحت حالة البلاغ الآن: ${selectedStatus}`, `Status is now: ${selectedStatus}`),
        );
        router.back();
      } else if (res.isConflict) {
        Alert.alert(
          t('تعارض في التحديث', 'Concurrency Conflict'),
          res.error || 'تم تعديل البلاغ من قبل غرفة التحكم',
        );
      } else {
        Alert.alert(t('خطأ', 'Error'), res.error || 'تعذر تحديث الحالة');
      }
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A2540" />
      <AppHeader
        titleAr="تحديث الحالة التشغيلية"
        titleEn="Update Operational Status"
        subtitleAr={`بلاغ: ${incident.incidentNumber}`}
        subtitleEn={`Incident: ${incident.incidentNumber}`}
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

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { direction: isRTL ? 'rtl' : 'ltr' }]}
      >
        {/* Current Status Card */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>
            {t('الحالة التشغيلية الحالية', 'Current Operational State')}
          </Text>
          <View style={styles.statusDisplayRow}>
            <StatusBadge
              value={currentStatus}
              labelAr={STATUS_DETAILS[currentStatus]?.labelAr || currentStatus}
              labelEn={STATUS_DETAILS[currentStatus]?.labelEn || currentStatus}
              type="custom"
              customColor="#1D4ED8"
            />
            <Text style={styles.statusDescText}>
              {t(
                STATUS_DETAILS[currentStatus]?.descAr || '',
                STATUS_DETAILS[currentStatus]?.descEn || '',
              )}
            </Text>
          </View>
        </View>

        {/* Permitted Target Transitions */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>
            {t('الانتقالات المسموحة بموجب بروتوكول العمليات', 'Permitted Status Transitions')}
          </Text>

          {permittedNext.length === 0 ? (
            <Text style={styles.terminalNotice}>
              {t(
                'هذا البلاغ في حالة نهائية، لا يمكن إجراء تغييرات إضافية.',
                'Terminal state. No further transitions permitted.',
              )}
            </Text>
          ) : (
            <View style={{ marginTop: 10, gap: 10 }}>
              {permittedNext.map((st) => {
                const isSelected = selectedStatus === st;
                const details = STATUS_DETAILS[st];
                return (
                  <TouchableOpacity
                    key={st}
                    style={[styles.transitionCard, isSelected && styles.transitionCardSelected]}
                    onPress={() => setSelectedStatus(st)}
                  >
                    <View style={styles.radioRow}>
                      <View
                        style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.transitionTitle,
                            isSelected && styles.transitionTitleSelected,
                          ]}
                        >
                          {t(details?.labelAr || st, details?.labelEn || st)}
                        </Text>
                        <Text style={styles.transitionSub}>
                          {t(details?.descAr || '', details?.descEn || '')}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* Notes Input */}
        {permittedNext.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.sectionHeader}>
              {t('ملاحظات الإجراء الميداني (اختياري)', 'Field Action Notes (Optional)')}
            </Text>
            <SearchInput
              value={transitionNotes}
              onChangeText={setTransitionNotes}
              placeholderAr={'مثال: تم الوصول للمصاب وبدء فحص العلامات الحيوية...'}
              placeholderEn={'e.g. Arrived on scene, assessing vitals...'}
              style={styles.notesInput}
            />

            <View style={{ marginTop: 20 }}>
              <PrimaryButton
                titleAr="تثبيت انتقال الحالة الميدانية"
                titleEn="Commit Status Transition"
                onPress={handleApplyTransition}
                isLoading={isUpdating}
                disabled={isUpdating || !selectedStatus}
              />
            </View>
          </View>
        )}
      </ScrollView>

      {/* Confirmation Dialog for Terminal States */}
      <ConfirmationDialog
        visible={showConfirmModal}
        titleAr={
          selectedStatus === 'COMPLETED' ? 'تأكيد إكمال المهمة الإسعافية' : 'تأكيد إلغاء المهمة'
        }
        titleEn={
          selectedStatus === 'COMPLETED'
            ? 'Confirm Mission Completion'
            : 'Confirm Mission Cancellation'
        }
        messageAr={
          selectedStatus === 'COMPLETED'
            ? 'هل أنت متأكد من تسليم المصاب أو اكتمال كافة الإجراءات الإسعافية؟ ستتوقف متابعة التتبع لهذا البلاغ.'
            : 'هل أنت متأكد من إلغاء البلاغ؟ سيتم إشعار غرفة العمليات المركزية على الفور.'
        }
        messageEn={
          selectedStatus === 'COMPLETED'
            ? 'Are you sure this emergency mission is finished? GPS telemetry for this run will terminate.'
            : 'Are you sure you want to cancel? Dispatch will be alerted.'
        }
        confirmTitleAr="تأكيد التحديث"
        confirmTitleEn="Confirm Update"
        cancelTitleAr="تراجع"
        cancelTitleEn="Go Back"
        onConfirm={executeTransition}
        onCancel={() => setShowConfirmModal(false)}
        isDestructive={(selectedStatus === 'COMPLETED' ? 'primary' : 'danger') === 'danger'}
      />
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
  card: {
    backgroundColor: '#132238',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 16,
  },
  sectionHeader: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
  },
  statusDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusDescText: {
    color: '#94A3B8',
    fontSize: 13,
    flex: 1,
  },
  terminalNotice: {
    color: '#94A3B8',
    fontSize: 13,
    fontStyle: 'italic',
  },
  transitionCard: {
    backgroundColor: '#0F172A',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
  },
  transitionCardSelected: {
    borderColor: '#38BDF8',
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#64748B',
  },
  radioCircleSelected: {
    borderColor: '#38BDF8',
    backgroundColor: '#38BDF8',
  },
  transitionTitle: {
    color: '#E2E8F0',
    fontSize: 15,
    fontWeight: '600',
  },
  transitionTitleSelected: {
    color: '#38BDF8',
    fontWeight: '700',
  },
  transitionSub: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  notesInput: {
    backgroundColor: '#0B1524',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    color: '#FFFFFF',
    padding: 12,
    minHeight: 48,
  },
});
