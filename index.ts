import { registerWidgetTaskHandler } from 'react-native-android-widget';
import { widgetTaskHandler } from './widget-task-handler';

registerWidgetTaskHandler(widgetTaskHandler);

// Expo Router se carga después para que el handler del widget esté registrado.
// eslint-disable-next-line import/first
import 'expo-router/entry';
