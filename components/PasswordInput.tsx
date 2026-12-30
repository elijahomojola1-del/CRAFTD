import Ionicons from '@expo/vector-icons/Ionicons';
import { forwardRef, useMemo, useState } from 'react';
import {
  StyleProp,
  StyleSheet,
  TextInputProps,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { TextInput } from './Type';
import { type Palette } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';

type Props = Omit<TextInputProps, 'secureTextEntry'> & {
  /** Overrides the box around the field, for screens whose inputs differ. */
  wrapperStyle?: StyleProp<ViewStyle>;
};

/**
 * A password field with a tap target that shows and hides what was typed.
 *
 * The defaults match `formStyles.input` and the login screen, so a screen that
 * uses either can drop this in without passing any style. The toggle state is
 * deliberately kept here rather than by the caller: nothing outside the field
 * needs to know whether the password is on screen, and every screen that owned
 * that state would have to repeat it.
 */
const PasswordInput = forwardRef<TextInput, Props>(function PasswordInput(
  { style, wrapperStyle, ...rest },
  ref,
) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [shown, setShown] = useState(false);

  return (
    <View style={[styles.wrapper, wrapperStyle]}>
      <TextInput
        ref={ref}
        {...rest}
        style={[styles.input, style]}
        secureTextEntry={!shown}
      />
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={shown ? 'Hide password' : 'Show password'}
        accessibilityState={{ checked: shown }}
        style={styles.eyeButton}
        onPress={() => setShown((prev) => !prev)}
        // The glyph is small; this keeps the tap area at a comfortable size.
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      >
        <Ionicons name={shown ? 'eye-off' : 'eye'} size={21} color={colors.textMuted} />
      </TouchableOpacity>
    </View>
  );
});

export default PasswordInput;

function makeStyles(colors: Palette) {
  return StyleSheet.create({
    wrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: 14,
      borderWidth: 1.5,
      borderColor: colors.border,
      marginBottom: 18,
      paddingRight: 6,
    },
    input: {
      flex: 1,
      color: colors.text,
      paddingHorizontal: 16,
      minWidth: 0,
      minHeight: 51,
      fontSize: 17,
    },
    eyeButton: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
}
