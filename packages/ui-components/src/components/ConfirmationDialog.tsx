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

export interface ConfirmationDialogProps {
  visible: boolean;
  titleAr: string;
  titleEn: string;
  messageAr: string;
  messageEn: string;
  confirmTitleAr?: string;
  confirmTitleEn?: string;
  cancelTitleAr?: string;
  cancelTitleEn?: string;
  isDestructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  visible,
  titleAr,
  titleEn,
  messageAr,
  messageEn,
  confirmTitleAr = 'تأكيد',
  confirmTitleEn = 'Confirm',
  cancelTitleAr = 'إلغاء',
  cancelTitleEn = 'Cancel',
  isDestructive = false,
  onConfirm,
  onCancel,
}) => {
  const { tokens, t, isRTL } = useTheme();

  if (!visible) return null;

  return (
    <Modal
      transparent={true}
      visible={visible}
      animationType="fade"
      onRequestClose={onCancel}
    >
      <TouchableWithoutFeedback onPress={onCancel}>
        <View
          style={[
            styles.backdrop,
            { backgroundColor: tokens.colors.surface.overlay },
          ]}
        >
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.modalCard,
                {
                  backgroundColor: tokens.colors.surface.card,
                  borderRadius: tokens.radii.xl,
                  padding: tokens.spacing.xl,
                },
              ]}
              accessible={true}
              accessibilityRole="alertdialog"
            >
              <Text
                style={[
                  styles.title,
                  {
                    color: isDestructive ? tokens.colors.emergency.base : tokens.colors.text.primary,
                    fontFamily: isRTL ? tokens.typography.fontFamily.arabic : tokens.typography.fontFamily.latin,
                    fontSize: tokens.typography.fontSize.title3,
                    textAlign: isRTL ? 'right' : 'left',
                  },
                ]}
              >
                {t(titleAr, titleEn)}
              </Text>

              <Text
                style={[
                  styles.message,
                  {
                    color: tokens.colors.text.secondary,
                    fontFamily: isRTL ? tokens.typography.fontFamily.arabic : tokens.typography.fontFamily.latin,
                    fontSize: tokens.typography.fontSize.body,
                    textAlign: isRTL ? 'right' : 'left',
                  },
                ]}
              >
                {t(messageAr, messageEn)}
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
                  accessibilityLabel={t(cancelTitleAr, cancelTitleEn)}
                  onPress={onCancel}
                  style={[
                    styles.cancelButton,
                    {
                      borderColor: tokens.colors.neutral[300],
                      borderRadius: tokens.radii.md,
                    },
                  ]}
                >
                  <Text style={[styles.cancelText, { color: tokens.colors.text.secondary }]}>
                    {t(cancelTitleAr, cancelTitleEn)}
                  </Text>
                </Pressable>

                <Pressable
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={t(confirmTitleAr, confirmTitleEn)}
                  onPress={onConfirm}
                  style={[
                    styles.confirmButton,
                    {
                      backgroundColor: isDestructive ? tokens.colors.emergency.base : tokens.colors.brand.primary,
                      borderRadius: tokens.radii.md,
                      marginStart: tokens.spacing.sm,
                    },
                  ]}
                >
                  <Text style={styles.confirmText}>
                    {t(confirmTitleAr, confirmTitleEn)}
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
  modalCard: {
    width: '100%',
    maxWidth: 420,
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  title: {
    fontWeight: '700',
    marginBottom: 8,
  },
  message: {
    lineHeight: 22,
    marginBottom: 20,
  },
  actionsRow: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  cancelButton: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontWeight: '600',
    fontSize: 14,
  },
  confirmButton: {
    minHeight: 46,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
