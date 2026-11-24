import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../theme';

type Point = { x: number; y: number };

/** Firma dibujada con el dedo. Devuelve un path SVG que se incrusta en el PDF. */
export default function SignaturePad({
  onChange,
}: {
  onChange: (path: string) => void;
}) {
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const current = useRef<Point[]>([]);

  function buildPath(points: Point[][]): string {
    return points
      .filter((stroke) => stroke.length > 1)
      .map((stroke) =>
        stroke
          .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(' '),
      )
      .join(' ');
  }

  function update(next: Point[][]) {
    setStrokes(next);
    onChange(buildPath(next));
  }

  function addPoint(event: { locationX: number; locationY: number }) {
    current.current = [
      ...current.current,
      { x: event.locationX, y: event.locationY },
    ];
    update([...strokes, [...current.current]]);
  }

  return (
    <View
      style={styles.pad}
      onLayout={() => undefined}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={(event) => {
        current.current = [];
        addPoint(event.nativeEvent);
      }}
      onResponderMove={(event) => addPoint(event.nativeEvent)}
      onResponderRelease={() => {
        current.current = [];
      }}
    >
      <Svg style={styles.svg}>
        {strokes.map((stroke, i) => (
          <Path
            key={i}
            d={stroke.map((p, j) => `${j === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')}
            fill="none"
            stroke={colors.cream}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </Svg>
      {strokes.length === 0 ? null : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: {
    height: 86,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.goldSoft,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  svg: { width: '100%', height: '100%' },
});
