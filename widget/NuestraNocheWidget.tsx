'use no memo';
import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';

/** Widget de inicio: no puede usar hooks ni componentes de React Native. */
export function NuestraNocheWidget() {
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        justifyContent: 'center',
        padding: 16,
        backgroundColor: '#3E1017',
        borderRadius: 16,
      }}
      accessibilityLabel="Abrir Nuestra Noche"
    >
      <TextWidget
        text="NUESTRA NOCHE"
        style={{ fontSize: 11, letterSpacing: 2, color: '#C9A227', fontWeight: '700' }}
      />
      <TextWidget
        text="Tus postales te esperan"
        style={{ fontSize: 17, color: '#F3E9DC', marginTop: 6 }}
      />
      <TextWidget
        text="3 gratis al mes · abre para crear"
        style={{ fontSize: 11, color: '#A89A8F', marginTop: 6 }}
      />
    </FlexWidget>
  );
}
