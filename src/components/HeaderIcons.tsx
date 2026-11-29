import { StyleSheet, View } from 'react-native';

import { colors } from '../theme';

/** Envelope drawn from shapes, in the ink colour of the other rail and header icons. */
export function EnvelopeIcon() {
  return (
    <View style={styles.envelope}>
      <View style={[styles.flap, styles.flapLeft]} />
      <View style={[styles.flap, styles.flapRight]} />
    </View>
  );
}

/** Pushpin drawn from shapes: a round head on a short needle. */
export function PinIcon() {
  return (
    <View style={styles.pin}>
      <View style={styles.pinHead} />
      <View style={styles.pinNeck} />
      <View style={styles.pinNeedle} />
    </View>
  );
}

const styles = StyleSheet.create({
  envelope: {
    width: 26,
    height: 19,
    borderWidth: 1.6,
    borderColor: colors.ink,
    borderRadius: 2,
  },
  flap: {
    position: 'absolute',
    top: 4.2,
    width: 16.4,
    height: 1.6,
    backgroundColor: colors.ink,
  },
  flapLeft: {
    left: -1.7,
    transform: [{ rotate: '37.6deg' }],
  },
  flapRight: {
    left: 11.3,
    transform: [{ rotate: '-37.6deg' }],
  },
  pin: {
    width: 14,
    height: 24,
    alignItems: 'center',
  },
  pinHead: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.ink,
  },
  pinNeck: {
    width: 7,
    height: 3,
    backgroundColor: colors.ink,
  },
  pinNeedle: {
    width: 2,
    height: 9,
    backgroundColor: colors.ink,
  },
});
