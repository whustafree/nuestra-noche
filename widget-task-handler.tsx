import React from 'react';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { NuestraNocheWidget } from './widget/NuestraNocheWidget';

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
      props.renderWidget(<NuestraNocheWidget />);
      break;
    default:
      break;
  }
}
