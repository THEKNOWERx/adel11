import React from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface PermissionDialogProps {
  visible: boolean;
  permissionType: 'location' | 'notifications' | 'phone';
  onGrant: () => void;
  onDismiss: () => void;
}

export const PermissionDialog: React.FC<PermissionDialogProps> = ({
  visible,
  permissionType,
  onGrant,
  onDismiss,
}) => {
  const { tokens, t, isRTL } = useTheme();

  if (!visible) return null;

  const getPermissionDetails = () => {
    switch (permissionType) {
      case 'location':
        return {
          icon: '📍',
          titleAr: 'تفعيل إذن الموقع الجغرافي (GPS)',
          titleEn: 'Enable Location Services (GPS)',
          descAr: 'يتطلب توجيه أقرب طواقم الإسعاف والمستجيبين تحديد موقعك الجغرافي بدقة في حالات الطوارئ الطبية الحرجة.',
          descEn: 'Accurate emergency dispatch requires precise coordinates to direct the nearest accredited responder to your location.',
        };
      case 'notifications':
        return {
          icon: '🔔',
          titleAr: 'تفعيل الإشعارات الحرجة',
          titleEn: 'Enable Critical Notifications',
          descAr: 'لاستلام تحديثات وصول المستجيب وتنبيهات الطوارئ الفورية دون تأخير.',
          descEn: 'Required to receive real-time responder arrival updates and critical dispatch notifications without delay.',
        };
      case 'phone':
      default:
        return {
          icon: '📞',
          titleAr: 'إذن الاتصال الهاتفي المباشر',
          titleEn: 'Direct Telephone Call Permission',
          descAr: 'للاتصال الفوري بمركز عمليات الدفاع المدني 911 عند انقطاع الاتصال بالإنترنت.',
          descEn: 'Enables direct phone calling to Jordan Civil Defense 911 when internet connectivity is degraded.',
        };
    }
  };

  const details = getPermissionDetails();

  return (
    <Modal
      transparent={true}
      visible={visible}
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <TouchableWithoutFeedback onPress={onDismiss}>
        <View
          style={[
            styles.backdrop,
            { backgroundColor: tokens.colors.surface.overlay },
          ]}
        >
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.card,
                {
                  backgroundColor: tokens.colors.surface.card,
                  borderRadius: tokens.radii.xl,
                  padding: tokens.spacing.xl,
                },
              ]}
              accessible={true}
              accessibilityRole="alertdialog"
            >
              <Text style={styles.icon}>{details.icon}</Text>

              <Text
                style={[
                  styles.title,
                  {
                    color: tokens.colors.text.primary,
                    fontFamily: isRTL ? tokens.typography.fontFamily.arabic : tokens.typography.fontFamily.latin,
                    fontSize: tokens.typography.fontSize.title3,
                    textAlign: isRTL ? 'right' : 'left',
                  },
                ]}
              >
                {t(details.titleAr, details.titleEn)}
              </Text>

              <Text
                style={[
                  styles.description,
                  {
                    color: tokens.colors.text.secondary,
                    fontFamily: isRTL ? tokens.typography.fontFamily.arabic : tokens.typography.fontFamily.latin,
                    fontSize: tokens.typography.fontSize.body,
                    textAlign: isRTL ? 'right' : 'left',
                  },
                ]}
              >
                {t(details.descAr, details.descEn)}
              </Text>

              {/* Action Buttons */}
              <View
                style={[
                  styles.actionsRow,
                  { flexDirection: isRTL ? 'row-reverse' : 'row' },
                ]}
              >
                <Pressable
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={t('لاحقاً', 'Not now')}
                  onPress={onDismiss}
                  style={[
                    styles.dismissButton,
                    {
                      borderColor: tokens.colors.neutral[300],
                      borderRadius: tokens.radii.md,
                    },
                  ]}
                >
                  <Text style={[styles.dismissText, { color: tokens.colors.text.secondary }]}>
                    {t('لاحقاً', 'Not Now')}
                  </Text>
                </Pressable>

                <Pressable
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={t('السماح بالمتابعة', 'Allow and proceed')}
                  onPress={onGrant}
                  style={[
                    styles.grantButton,
                    {
                      backgroundColor: tokens.colors.action.primary,
                      borderRadius: tokens.radii.md,
                      marginStart: tokens.spacing.sm,
                    },
                  ]}
                >
                  <Text style={styles.grantText}>
                    {t('السماح والمتابعة ✓', 'Allow & Continue ✓')}
                  </Text>
                </Pressable>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  icon: {
    fontSize: 40,
    marginBottom: 12,
    textAlign: 'center',
  },
  title: {
    fontWeight: '700',
    marginBottom: 8,
  },
  description: {
    lineHeight: 22,
    marginBottom: 24,
  },
  actionsRow: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  dismissButton: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dismissText: {
    fontWeight: '600',
    fontSize: 14,
  },
  grantButton: {
    minHeight: 46,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grantText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
