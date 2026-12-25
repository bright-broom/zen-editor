export interface ThemeColors {
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  popover: string;
  popoverForeground: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  destructive: string;
  destructiveForeground: string;
  border: string;
  input: string;
  ring: string;
}

export interface EditorColors {
  background: string;
  foreground: string;
  whitespace: string;
  lineNumber: string;
  selection: string;
  cursor: string;
}

export interface EditorTheme {
  id: string;
  name: string;
  nameJa: string;
  type: 'light' | 'dark';
  colors: ThemeColors;
  preview: {
    bg: string;
    accent: string;
    text: string;
  };
  editor: EditorColors;
}
