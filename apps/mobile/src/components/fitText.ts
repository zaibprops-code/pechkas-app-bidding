/**
 * How wide a line of text is in the sign-in boxes' font (Plus Jakarta Sans
 * SemiBold), in ems: the sum of each letter's width, measured once in the
 * demo with the app's own font. A long email address is drawn smaller so the
 * whole of it shows (AuthField `fit`), instead of its start sliding out of
 * the box where nobody can check it.
 */
const EM: Record<string, number> = { "!": 0.341, "\"": 0.464, "#": 0.873, "$": 0.647, "%": 1.022, "&": 0.774, "'": 0.289, "(": 0.351, ")": 0.351, "*": 0.52, "+": 0.642, ",": 0.328, "-": 0.566, ".": 0.347, "/": 0.481, "0": 0.716, "1": 0.392, "2": 0.598, "3": 0.611, "4": 0.646, "5": 0.615, "6": 0.601, "7": 0.554, "8": 0.631, "9": 0.601, ":": 0.347, ";": 0.367, "<": 0.642, "=": 0.642, ">": 0.642, "?": 0.555, "@": 0.928, "A": 0.692, "B": 0.692, "C": 0.777, "D": 0.741, "E": 0.601, "F": 0.584, "G": 0.813, "H": 0.734, "I": 0.272, "J": 0.39, "K": 0.671, "L": 0.539, "M": 0.874, "N": 0.739, "O": 0.878, "P": 0.646, "Q": 0.878, "R": 0.654, "S": 0.647, "T": 0.532, "U": 0.712, "V": 0.682, "W": 1.008, "X": 0.64, "Y": 0.648, "Z": 0.576, "[": 0.382, "\\": 0.481, "]": 0.382, "^": 0.642, "_": 0.641, "`": 0.372, "a": 0.578, "b": 0.67, "c": 0.606, "d": 0.67, "e": 0.613, "f": 0.402, "g": 0.655, "h": 0.586, "i": 0.245, "j": 0.245, "k": 0.567, "l": 0.245, "m": 0.919, "n": 0.586, "o": 0.653, "p": 0.67, "q": 0.67, "r": 0.362, "s": 0.512, "t": 0.405, "u": 0.586, "v": 0.55, "w": 0.855, "x": 0.535, "y": 0.569, "z": 0.471, "{": 0.371, "|": 0.363, "}": 0.371, "~": 0.642 };

/** The width of `text` in ems; a letter not in the table counts as a wide one. */
export function textEm(text: string): number {
  let w = 0;
  for (const ch of text) w += EM[ch] ?? 0.7;
  return w;
}

/** The largest font size from `max` down to `min` at which `text` fits `width` points. */
export function fitSize(text: string, width: number, max: number, min: number): number {
  const em = textEm(text);
  if (!width || !em) return max;
  return Math.max(min, Math.min(max, Math.floor(width / em)));
}
