import { Host, TextInput } from '@expo/ui';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fonts, hardShadow, usePalette } from '@/theme';

type InputProps = ComponentProps<typeof TextInput>;

type Props = {
  label: string;
  onChangeText: (text: string) => void;
  error?: string;
} & Pick<
  InputProps,
  'placeholder' | 'secureTextEntry' | 'keyboardType' | 'autoComplete' | 'autoCapitalize' | 'returnKeyType' | 'onSubmitEditing' | 'editable' | 'defaultValue'
>;

/**
 * Campo de formulário: o input é o nativo do @expo/ui (SwiftUI/Compose, com preenchimento
 * automático de senha do sistema); a moldura com sombra chapada é da marca, em React Native.
 */
export function Field({ label, error, onChangeText, ...input }: Props) {
  const c = usePalette();

  return (
    <View style={styles.group}>
      <Text style={[styles.label, { color: c.fg }]}>{label}</Text>
      <View style={styles.frameWrap}>
        <View style={[styles.shadow, { backgroundColor: c.ink }]} />
        <View style={[styles.frame, { backgroundColor: c.surface, borderColor: error ? c.danger : c.ink }]}>
          <Host style={styles.host}>
            <TextInput
              {...input}
              accessibilityLabel={label}
              autoCorrect={false}
              onChangeText={onChangeText}
              placeholderTextColor={c.subtle}
              cursorColor={c.brand}
              selectionColor={c.brand}
              textStyle={{ color: c.fg, fontSize: 17 }}
            />
          </Host>
        </View>
      </View>
      {error ? <Text style={[styles.error, { color: c.danger }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  label: { fontFamily: fonts.bold, fontSize: 15 },
  frameWrap: { height: 52, marginRight: hardShadow.sm, marginBottom: hardShadow.sm },
  shadow: {
    position: 'absolute',
    top: hardShadow.sm,
    left: hardShadow.sm,
    right: -hardShadow.sm,
    bottom: -hardShadow.sm,
    borderRadius: 14,
  },
  frame: { flex: 1, borderWidth: 3, borderRadius: 14, justifyContent: 'center', paddingHorizontal: 14 },
  host: { flex: 1 },
  error: { fontFamily: fonts.semibold, fontSize: 14 },
});
