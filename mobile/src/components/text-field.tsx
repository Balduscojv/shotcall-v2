import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { fonts, usePalette } from '@/theme';

type Props = TextInputProps & {
  label?: string;
  /** Texto pequeno embaixo (dica ou contador). O erro, se houver, toma o lugar. */
  hint?: string;
  error?: string | null;
};

/** Campo de texto da marca (Field do web): rótulo, contorno grosso e erro embaixo. */
export function TextField({ label, hint, error, style, multiline, ...rest }: Props) {
  const c = usePalette();
  return (
    <View style={styles.wrap}>
      {label ? <Text style={[styles.label, { color: c.muted }]}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={c.subtle}
        multiline={multiline}
        accessibilityLabel={label}
        style={[
          styles.input,
          multiline && styles.multi,
          { color: c.fg, backgroundColor: c.surface, borderColor: error ? c.danger : c.ink },
          style,
        ]}
        {...rest}
      />
      {error ? (
        <Text style={[styles.hint, { color: c.danger, fontFamily: fonts.bold }]} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text style={[styles.hint, { color: c.subtle }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontFamily: fonts.bold, fontSize: 14 },
  input: { minHeight: 48, borderWidth: 2, borderRadius: 14, paddingHorizontal: 14, fontFamily: fonts.semibold, fontSize: 16 },
  multi: { minHeight: 96, paddingTop: 12, paddingBottom: 12, textAlignVertical: 'top' },
  hint: { fontFamily: fonts.sans, fontSize: 13 },
});
