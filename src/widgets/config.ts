import { EMPTY_LINE, type WidgetProps } from '../lib/widget';

/** Must match `widgets[].name` for expo-widgets in app.json. */
export const WIDGET_NAME = 'AlmostMineFill';

/** Shown before the app has sent anything (e.g. right after install). */
export const initialWidgetProps: WidgetProps = {
  empty: true,
  name: 'Almost Mine',
  pct: 0,
  line: EMPTY_LINE,
  imageUri: null,
  initial: '+',
};
