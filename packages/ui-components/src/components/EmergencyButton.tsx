import React, { useState, useRef } from 'react';
import { Pressable, Text, View, StyleSheet, ViewStyle, StyleProp, Vibration } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface EmergencyButtonProps {
  onTrigger: () => void;
  labelAr?: string;
  labelEn?: string;
  sublabelAr?: string;
  sublabelEn?: string;
  holdDurationSeconds?: number;
  style?: StyleProp<ViewStyle>;
}

export const EmergencyButton: React.FC<EmergencyButtonProps> = ({
  onTrigger,
  labelAr = 'S O S',
  labelEn = 'S O S',
  sublabelAr = 'طلب نجدة طارئة',
  sublabelEn = 'Emergency Assistance',
  holdDurationSeconds = 3.0,
  style,
}) => {
  const { tokens, t, isRTL } = useTheme();
  const [isHolding, setIsHolding] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const startHold = () => {
    setIsHolding(true);
    setHoldProgress(0);

    // Haptic feedback start
    try {
      Vibration.vibrate(100);
    } catch {
      // Ignore vibration error on unsupported platforms
    }

    const intervalMs = 50;
    const totalSteps = (holdDurationSeconds * 1000) / intervalMs;
    let currentStep = 0;

    intervalRef.current = setInterval(() => {
      currentStep++;
      setHoldProgress(Math.min(100, Math.round((currentStep / totalSteps) * 100)));
    }, intervalMs);

    timerRef.current = setTimeout(() => {
      stopHold();
      try {
        Vibration.vibrate([0, 200, 100, 200]);
      } catch {}
      onTrigger();
    }, holdDurationSeconds * 1000);
  };

  const stopHold = () => {
    setIsHolding(false);
    setHoldProgress(0);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const a11yLabel = isRTL
    ? `${sublabelAr}. اضغط واستمر لمدة ثلاث ثوانٍ للطلب المباشر.`
    : `${sublabelEn}. Press and hold for three seconds for immediate dispatch.`;

  return (
    <View style={styles.container}>
      {/* Outer breathing halo */}
      <View
        style={[
          styles.halo,
          {
            width: tokens.touchTargets.emergencySosButtonDiameterPx + 24,
            height: tokens.touchTargets.emergencySosButtonDiameterPx + 24,
            borderRadius: tokens.radii.full,
            backgroundColor: isHolding ? 'rgba(211, 47, 47, 0.4)' : 'rgba(211, 47, 47, 0.15)',
          },
        ]}
      >
        <Pressable
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={a11yLabel}
          accessibilityHint={
            isRTL
              ? 'ينشئ بلاغ طوارئ مباشر وفوري لأقرب كادر استجابة والدفاع المدني'
              : 'Creates an emergency dispatch request for nearest medical responders'
          }
          onPressIn={startHold}
          onPressOut={stopHold}
          style={({ pressed }) => [
            styles.button,
            {
              width: tokens.touchTargets.emergencySosButtonDiameterPx,
              height: tokens.touchTargets.emergencySosButtonDiameterPx,
              borderRadius: tokens.radii.full,
              backgroundColor: pressed
                ? tokens.colors.emergency.dark
                : tokens.colors.emergency.base,
              shadowColor: tokens.colors.emergency.base,
            },
            style,
          ]}
        >
          <Text
            style={[
              styles.label,
              {
                color: tokens.colors.emergency.contrastText,
                fontFamily: isRTL
                  ? tokens.typography.fontFamily.arabic
                  : tokens.typography.fontFamily.latin,
                fontSize: tokens.typography.fontSize.title1,
                fontWeight: tokens.typography.fontWeight.heavy,
              },
            ]}
          >
            {t(labelAr, labelEn)}
          </Text>

          {isHolding && <Text style={styles.progressText}>{holdProgress}%</Text>}
        </Pressable>
      </View>

      <Text
        style={[
          styles.sublabel,
          {
            color: tokens.colors.text.primary,
            fontFamily: isRTL
              ? tokens.typography.fontFamily.arabic
              : tokens.typography.fontFamily.latin,
            fontSize: tokens.typography.fontSize.subhead,
            fontWeight: tokens.typography.fontWeight.bold,
          },
        ]}
      >
        {t(sublabelAr, sublabelEn)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
  },
  halo: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
  },
  label: {
    letterSpacing: 2,
    textAlign: 'center',
  },
  progressText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  sublabel: {
    marginTop: 12,
    textAlign: 'center',
  },
});
