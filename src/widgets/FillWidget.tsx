// Web (and tests): there is no home screen widget, so updates do nothing.
import type { WidgetProps } from '../lib/widget';

const FillWidget = {
  updateSnapshot(_props: WidgetProps): void {},
  updateTimeline(_entries: { date: Date; props: WidgetProps }[]): void {},
};

export default FillWidget;
