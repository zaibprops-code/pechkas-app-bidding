import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

type Props = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** How far it sinks when pressed. 0.97 for cards, 0.94 for small chips. */
  sink?: number;
};

/**
 * Anything tappable. It presses in, and that is all: no buzz. The owner
 * (28 November 2026): a vibration at every tap of every button is not how
 * big apps feel, and they keep it for rare moments. A vibration belongs
 * only where something important has just happened, and is added there on
 * purpose, never here.
 *
 * Only `transform` changes on press — never a colour. A control whose text
 * colour differs between two states must not ease between them: halfway
 * through, the text and its background become the same grey and the words
 * vanish under the thumb. Learnt the hard way on the website.
 */
export function Press({ style, sink = 0.97, ...rest }: Props) {
  return (
    <Pressable
      {...rest}
      style={({ pressed }) => [style, pressed && { transform: [{ scale: sink }] }]}
    />
  );
}
