// The app's lettering. Use these in place of React Native's own Text and TextInput:
// they turn a style's fontWeight into the right font file, which phones need.
import { createContext, forwardRef, useContext } from 'react';
import { StyleSheet, Text as RNText, TextInput as RNTextInput, type TextInputProps, type TextProps, type TextStyle } from 'react-native';

export const FONT = { text: 'Familjen-Medium', bold: 'Familjen-Bold', mono: 'DMMono-Medium' };

const Nested = createContext(false);

function family(style: TextStyle | undefined, nested: boolean): TextStyle | null {
  if (style?.fontFamily) return null;
  const weight = style?.fontWeight;
  // A piece of text inside another keeps its parent's lettering unless it asks for its own.
  if (nested && weight === undefined) return null;
  const heavy = weight === 'bold' || Number(weight) >= 600;
  return { fontFamily: heavy ? FONT.bold : FONT.text, fontWeight: 'normal' };
}

export function Text({ style, ...rest }: TextProps) {
  const nested = useContext(Nested);
  return (
    <Nested.Provider value={true}>
      <RNText {...rest} style={[style, family(StyleSheet.flatten(style), nested)]} />
    </Nested.Provider>
  );
}

export type TextInput = RNTextInput;
export const TextInput = forwardRef<RNTextInput, TextInputProps>(function TextInput({ style, ...rest }, ref) {
  return <RNTextInput ref={ref} {...rest} style={[style, family(StyleSheet.flatten(style), false)]} />;
});
