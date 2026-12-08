import React from 'react';
import { View, TextInput, Pressable, Text, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface SearchInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholderAr?: string;
  placeholderEn?: string;
  onClear?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  onChangeText,
  placeholderAr = 'البحث عن مستشفى، صيدلية مناوبة، أو حالة إسعاف...',
  placeholderEn = 'Search hospital, on-call pharmacy, or first aid guide...',
  onClear,
  style,
}) => {
  const { tokens, t, isRTL } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: tokens.colors.surface.card,
          borderColor: tokens.colors.neutral[300],
          borderRadius: tokens.radii.md,
          minHeight: tokens.touchTargets.buttonPrimaryHeightPx,
          paddingHorizontal: tokens.spacing.base,
          flexDirection: isRTL ? 'row-reverse' : 'row',
        },
        style,
      ]}
      accessibilityRole="search"
    >
      <Text style={styles.searchIcon}>🔍</Text>

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={t(placeholderAr, placeholderEn)}
        placeholderTextColor={tokens.colors.neutral[400]}
        style={[
          styles.input,
          {
            fontFamily: isRTL
              ? tokens.typography.fontFamily.arabic
              : tokens.typography.fontFamily.latin,
            fontSize: tokens.typography.fontSize.body,
            color: tokens.colors.text.primary,
            textAlign: isRTL ? 'right' : 'left',
          },
        ]}
        accessibilityLabel={t('خانة البحث', 'Search field')}
        returnKeyType="search"
      />

      {value.length > 0 && onClear && (
        <Pressable
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={t('مسح نص البحث', 'Clear search text')}
          onPress={onClear}
          style={styles.clearButton}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.clearIcon}>✕</Text>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1.5,
    alignItems: 'center',
    marginVertical: 6,
  },
  searchIcon: {
    fontSize: 16,
    marginHorizontal: 4,
  },
  input: {
    flex: 1,
    height: '100%',
    paddingVertical: 8,
    marginHorizontal: 8,
  },
  clearButton: {
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearIcon: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '700',
  },
});
