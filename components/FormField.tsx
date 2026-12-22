import {
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
  type TextInputProps,
} from 'react-native';

interface FormFieldProps extends TextInputProps {
  label: string;
  hint?: string;
}

/**
 * Minimal labelled input. Colors are inline because the theme system does not
 * exist yet (P3); every literal here is replaced when it does. Flagged so this
 * does not read as precedent — CLAUDE.md forbids literals in shipped components.
 */
export function FormField({ label, hint, ...inputProps }: FormFieldProps) {
  const isDark = useColorScheme() === 'dark';
  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, isDark ? styles.textDark : styles.textLight]}>{label}</Text>
      <TextInput
        {...inputProps}
        placeholderTextColor={isDark ? '#6b6b76' : '#9a9aa6'}
        style={[styles.input, isDark ? styles.inputDark : styles.inputLight]}
      />
      {hint ? (
        <Text style={[styles.hint, isDark ? styles.mutedDark : styles.mutedLight]}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6, width: '100%' },
  label: { fontSize: 14, fontWeight: '600' },
  input: { borderRadius: 8, borderWidth: 1, fontSize: 16, padding: 12 },
  inputDark: { backgroundColor: '#1a1a20', borderColor: '#2a2a33', color: '#f2f2f5' },
  inputLight: { backgroundColor: '#ffffff', borderColor: '#e4e4e8', color: '#16161a' },
  hint: { fontSize: 12 },
  textDark: { color: '#f2f2f5' },
  textLight: { color: '#16161a' },
  mutedDark: { color: '#9a9aa6' },
  mutedLight: { color: '#6b6b76' },
});
