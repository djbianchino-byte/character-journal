import { Image, StyleSheet } from 'react-native';

const pin = require('../../assets/ui/pin.png');
const envelope = require('../../assets/ui/envelope.png');

/** Pushpin icon, drawn in Figma at 24px and exported to match the rail icons. */
export function PinIcon() {
  return <Image source={pin} style={styles.icon} resizeMode="contain" />;
}

/** Envelope icon, drawn in Figma at 24px and exported to match the rail icons. */
export function EnvelopeIcon() {
  return <Image source={envelope} style={styles.icon} resizeMode="contain" />;
}

const styles = StyleSheet.create({
  icon: {
    width: 24,
    height: 24,
  },
});
