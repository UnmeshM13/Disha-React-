import { Platform } from 'react-native';

// Tokens from the Stitch "Marine Tactical Instrument" design.
export const Colors = {
  bg: '#09141f',       // screen background
  panel: '#16202c',    // cards
  raised: '#202b37',   // tiles inside cards, secondary buttons
  input: '#050f1a',    // text fields
  accent: '#4cd6fb',   // highlights, active tab, left rails
  button: '#00b4d8',   // primary buttons
  onAccent: '#003642', // text on primary buttons
  warning: '#f28c00',
  danger: '#e63946',
  dangerDark: '#93000a',
  dangerSoft: '#ffb4ab',
  success: '#4ade80',
  text: '#d8e3f3',
  subtext: '#a9b8bf',
};

// Instrument readouts: platform monospace stands in for JetBrains Mono (no font package needed).
export const Mono = Platform.select({ ios: 'Menlo', default: 'monospace' });
