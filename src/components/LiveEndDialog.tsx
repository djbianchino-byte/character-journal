import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius } from '../theme';

type Props = {
  visible: boolean;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Confirms before ending. Ending saves the transcript, rolls and pins to an archive. */
export function LiveEndDialog({ visible, busy, onCancel, onConfirm }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel="Cancel" />
        <View style={styles.card} accessibilityRole="alert">
          <Text style={styles.title}>End the session?</Text>
          <Text style={styles.body}>
            Are you sure you want to end the session? The transcript, dice rolls and pinned items will be
            saved to the archive.
          </Text>
          <View style={styles.actions}>
            <Pressable
              onPress={onCancel}
              accessibilityRole="button"
              accessibilityLabel="Cancel ending the session"
              style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel="Confirm end session"
              accessibilityState={{ disabled: busy }}
              style={({ pressed }) => [styles.confirm, busy && styles.pressed, pressed && styles.pressed]}
            >
              <Text style={styles.confirmText}>End Session</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.scrim,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    padding: 18,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    backgroundColor: colors.parchmentLight,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 24,
    lineHeight: 27,
    color: colors.ink,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkSoft,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 14,
    marginTop: 6,
  },
  cancel: {
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  cancelText: {
    fontFamily: fonts.display,
    fontSize: 16,
    color: colors.muted,
  },
  confirm: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.hp,
    backgroundColor: colors.hp,
  },
  confirmText: {
    fontFamily: fonts.display,
    fontSize: 16,
    color: colors.cream,
  },
  pressed: {
    opacity: 0.7,
  },
});
