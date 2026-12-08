import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface TripMapPoint {
  latitude: number;
  longitude: number;
}

export interface TripMapProps {
  pickup: TripMapPoint;
  dropoff?: TripMapPoint | null;
  /** Live unit (ambulance / transport van) position. */
  unit?: TripMapPoint | null;
  /** Which leg to draw from the unit: towards the pickup or towards the drop-off. */
  routeTarget?: 'pickup' | 'dropoff';
  height?: number;
  /** Shows an expanding pulse around the pickup while searching for a unit. */
  searching?: boolean;
  style?: StyleProp<ViewStyle>;
}

interface Projected {
  x: number;
  y: number;
}

const PADDING = 36;

/**
 * Schematic live trip map (no native map SDK required).
 * Projects pickup, drop-off and unit coordinates into the view and draws the active leg.
 */
export const TripMap: React.FC<TripMapProps> = ({
  pickup,
  dropoff,
  unit,
  routeTarget = 'pickup',
  height = 260,
  searching = false,
  style,
}) => {
  const { tokens, t } = useTheme();
  const [width, setWidth] = useState(0);

  const project = useMemo(() => {
    const points = [pickup, dropoff, unit].filter((p): p is TripMapPoint => !!p);
    const lats = points.map((p) => p.latitude);
    const lngs = points.map((p) => p.longitude);
    // Keep a minimum span (~1.5 km) so a single point is centred, not stretched
    const minSpan = 0.015;
    let minLat = Math.min(...lats);
    let maxLat = Math.max(...lats);
    let minLng = Math.min(...lngs);
    let maxLng = Math.max(...lngs);
    if (maxLat - minLat < minSpan) {
      const mid = (maxLat + minLat) / 2;
      minLat = mid - minSpan / 2;
      maxLat = mid + minSpan / 2;
    }
    if (maxLng - minLng < minSpan) {
      const mid = (maxLng + minLng) / 2;
      minLng = mid - minSpan / 2;
      maxLng = mid + minSpan / 2;
    }
    const innerW = Math.max(width - PADDING * 2, 1);
    const innerH = Math.max(height - PADDING * 2, 1);
    return (p: TripMapPoint): Projected => ({
      x: PADDING + ((p.longitude - minLng) / (maxLng - minLng)) * innerW,
      y: PADDING + (1 - (p.latitude - minLat) / (maxLat - minLat)) * innerH,
    });
  }, [pickup, dropoff, unit, width, height]);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  const pickupXY = project(pickup);
  const dropoffXY = dropoff ? project(dropoff) : null;
  const unitXY = unit ? project(unit) : null;
  const legTarget = routeTarget === 'dropoff' && dropoffXY ? dropoffXY : pickupXY;

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.container,
        { height, backgroundColor: '#E8EEF3', borderRadius: tokens.radii.lg },
        style,
      ]}
      accessible={true}
      accessibilityRole="image"
      accessibilityLabel={t('خريطة الرحلة المباشرة', 'Live trip map')}
    >
      {/* Decorative street grid */}
      {[0.2, 0.45, 0.7].map((f) => (
        <View key={`h${f}`} style={[styles.road, styles.roadH, { top: height * f }]} />
      ))}
      {[0.25, 0.55, 0.8].map((f) => (
        <View key={`v${f}`} style={[styles.road, styles.roadV, { left: `${f * 100}%` }]} />
      ))}

      {width > 0 && (
        <>
          {dropoffXY && routeTarget === 'pickup' && (
            <Segment from={pickupXY} to={dropoffXY} color="#94A3B8" dashed />
          )}
          {unitXY && <Segment from={unitXY} to={legTarget} color={tokens.colors.action.primary} />}
          {dropoffXY && routeTarget === 'dropoff' && !unitXY && (
            <Segment from={pickupXY} to={dropoffXY} color={tokens.colors.action.primary} />
          )}

          {searching && (
            <View
              style={[
                styles.pulse,
                {
                  left: pickupXY.x - 48,
                  top: pickupXY.y - 48,
                  borderColor: tokens.colors.action.primary,
                },
              ]}
            />
          )}

          <Pin xy={pickupXY} color={tokens.colors.action.primary} glyph="●" />
          {dropoffXY && <Pin xy={dropoffXY} color={tokens.colors.emergency.base} glyph="🏥" />}
          {unitXY && <Pin xy={unitXY} color="#FFFFFF" glyph="🚑" large />}
        </>
      )}
    </View>
  );
};

const Segment: React.FC<{ from: Projected; to: Projected; color: string; dashed?: boolean }> = ({
  from,
  to,
  color,
  dashed,
}) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: (from.x + to.x) / 2 - length / 2,
        top: (from.y + to.y) / 2 - 2,
        width: length,
        height: 0,
        borderTopWidth: 4,
        borderColor: color,
        borderStyle: dashed ? 'dashed' : 'solid',
        transform: [{ rotate: `${angle}deg` }],
      }}
    />
  );
};

const Pin: React.FC<{ xy: Projected; color: string; glyph: string; large?: boolean }> = ({
  xy,
  color,
  glyph,
  large,
}) => {
  const size = large ? 40 : 28;
  return (
    <View
      pointerEvents="none"
      style={[
        styles.pin,
        {
          left: xy.x - size / 2,
          top: xy.y - size / 2,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
      ]}
    >
      <Text style={{ fontSize: large ? 22 : 14, color: '#FFFFFF' }}>{glyph}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
    position: 'relative',
  },
  road: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
  },
  roadH: {
    left: 0,
    right: 0,
    height: 10,
  },
  roadV: {
    top: 0,
    bottom: 0,
    width: 10,
  },
  pulse: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2,
    opacity: 0.4,
  },
  pin: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
});
