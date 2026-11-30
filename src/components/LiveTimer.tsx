import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { colors, fonts } from '../theme';

/** HH:MM:SS for a duration in milliseconds. */
export function formatDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return [hours, minutes, seconds].map(value => String(value).padStart(2, '0')).join(':');
}

/** Clock time for a transcript entry, HH:MM. */
export function formatClock(timestamp: number) {
  const date = new Date(timestamp);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

type Props = {
  startedAt: number;
};

/** Counts up from the stored start time, so it stays correct after a refresh. */
export function LiveTimer({ startedAt }: Props) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <Text style={styles.timer} accessibilityLabel="Session time">
      {formatDuration(now - startedAt)}
    </Text>
  );
}

const styles = StyleSheet.create({
  timer: {
    fontFamily: fonts.numeral,
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: 1,
    color: colors.ink,
  },
});
