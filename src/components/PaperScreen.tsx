import type { ReactNode } from 'react';
import {
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, radius, SHEET_WIDTH } from '../theme';

const paper = require('../../assets/ui/paper-texture.jpg');
const handIcon = require('../../assets/ui/hand.png');

type Props = {
  kicker: string;
  title: string;
  onBack?: () => void;
  children: ReactNode;
  /** Fixed on top of the page, e.g. a floating button. Does not scroll. */
  overlay?: ReactNode;
  /** Shown in the top right corner of the header, e.g. a settings icon. */
  headerAction?: ReactNode;
  /** Set to false for pages that manage their own scrolling, such as a chat thread. */
  scroll?: boolean;
};

/** Parchment page used by the onboarding screens, framed like the character sheet. */
export function PaperScreen({
  kicker,
  title,
  onBack,
  children,
  overlay,
  headerAction,
  scroll = true,
}: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const framed = Platform.OS === 'web' && width >= 560;

  return (
    <View style={[styles.root, framed && styles.rootFramed]}>
      <View style={[styles.sheet, framed ? styles.sheetFramed : styles.sheetFull]}>
        <ImageBackground source={paper} resizeMode="cover" style={styles.paper}>
          <SafeAreaView edges={['top']} style={styles.safe}>
            <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={styles.header}>
              {onBack ? (
                <Pressable
                  onPress={onBack}
                  hitSlop={14}
                  accessibilityRole="button"
                  accessibilityLabel="Go back"
                  style={styles.back}
                >
                  <Image source={handIcon} style={styles.handIcon} resizeMode="contain" />
                </Pressable>
              ) : null}
              <Text style={styles.kicker}>{kicker}</Text>
              <Text style={[styles.title, headerAction ? styles.titleWithAction : null]}>{title}</Text>
              {headerAction ? <View style={styles.headerAction}>{headerAction}</View> : null}
            </View>

            {scroll ? (
              <ScrollView
                contentContainerStyle={[styles.content, { paddingBottom: 32 + insets.bottom }]}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {children}
              </ScrollView>
            ) : (
              <View style={styles.fill}>{children}</View>
            )}

            {overlay ? (
              <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
                {overlay}
              </View>
            ) : null}
            </KeyboardAvoidingView>
          </SafeAreaView>
        </ImageBackground>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.backdrop,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rootFramed: {
    padding: 24,
  },
  sheet: {
    width: '100%',
    backgroundColor: colors.parchment,
    overflow: 'hidden',
  },
  sheetFull: {
    flex: 1,
  },
  sheetFramed: {
    width: SHEET_WIDTH,
    height: '100%',
    maxHeight: 844,
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
    borderRadius: radius.sheet,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.35)',
  },
  paper: {
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 14,
  },
  back: {
    width: 40,
    height: 26,
    justifyContent: 'center',
    marginBottom: 10,
  },
  handIcon: {
    width: 35,
    height: 24,
  },
  kicker: {
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 1.8,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 32,
    lineHeight: 35,
    color: colors.ink,
    marginTop: 2,
  },
  headerAction: {
    position: 'absolute',
    top: 16,
    right: 24,
  },
  /** Keeps a long title clear of the header icons. */
  titleWithAction: {
    paddingRight: 76,
  },
  content: {
    paddingHorizontal: 24,
    gap: 12,
  },
  fill: {
    flex: 1,
    paddingHorizontal: 24,
  },
});
