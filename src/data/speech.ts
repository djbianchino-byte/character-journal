import { Platform } from 'react-native';

/**
 * Speech-to-text behind one small interface. The web build uses the browser's
 * Web Speech API. Native builds report it as unsupported for now. A cloud or
 * on-device provider can replace either implementation without touching screens.
 */
export type SpeechErrorCode = 'denied' | 'unavailable' | 'network' | 'unsupported' | 'failed';

export type SpeechEvent =
  | { type: 'interim'; text: string }
  | { type: 'final'; text: string }
  | { type: 'error'; code: SpeechErrorCode };

export type SpeechProvider = {
  supported: boolean;
  unsupportedReason: string;
  start(onEvent: (event: SpeechEvent) => void): void;
  stop(): void;
};

type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };

type RecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { resultIndex: number; results: ArrayLike<RecognitionResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
};

type RecognitionConstructor = new () => RecognitionLike;

const unsupported: SpeechProvider = {
  supported: false,
  unsupportedReason:
    'Voice capture works in the web app for now. Type the entries instead.',
  start(onEvent) {
    onEvent({ type: 'error', code: 'unsupported' });
  },
  stop() {},
};

/** Recognition that ends this quickly, several times in a row, is failing rather than pausing. */
const RAPID_END_MS = 1000;
const MAX_RAPID_ENDS = 3;

function createWebProvider(Recognition: RecognitionConstructor): SpeechProvider {
  let current: RecognitionLike | null = null;

  function release(instance: RecognitionLike) {
    if (current === instance) {
      current = null;
    }
    try {
      instance.stop();
    } catch {
      // The instance may already have stopped.
    }
  }

  function run(onEvent: (event: SpeechEvent) => void) {
    const instance = new Recognition();
    let startedAt = Date.now();
    let rapidEnds = 0;
    instance.lang = 'en-US';
    instance.continuous = true;
    instance.interimResults = true;
    current = instance;

    instance.onresult = event => {
      rapidEnds = 0;
      let pending = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) {
          onEvent({ type: 'final', text: result[0].transcript });
        } else {
          pending += result[0].transcript;
        }
      }
      if (pending.trim()) {
        onEvent({ type: 'interim', text: pending.trim() });
      }
    };

    instance.onerror = event => {
      // Events from a replaced instance are ignored.
      if (current !== instance) {
        return;
      }
      // Silence and deliberate stops are not failures.
      if (event.error === 'no-speech' || event.error === 'aborted') {
        return;
      }
      current = null;
      onEvent({ type: 'error', code: toCode(event.error) });
    };

    // The browser ends recognition after pauses, so keep it going while the speaker is still on.
    // Ending again straight away means it cannot run here, so stop instead of looping.
    instance.onend = () => {
      if (current !== instance) {
        return;
      }
      rapidEnds = Date.now() - startedAt < RAPID_END_MS ? rapidEnds + 1 : 0;
      if (rapidEnds >= MAX_RAPID_ENDS) {
        current = null;
        onEvent({ type: 'error', code: 'failed' });
        return;
      }
      startedAt = Date.now();
      try {
        instance.start();
      } catch {
        current = null;
        onEvent({ type: 'error', code: 'failed' });
      }
    };

    try {
      instance.start();
    } catch {
      current = null;
      onEvent({ type: 'error', code: 'failed' });
    }
  }

  return {
    supported: true,
    unsupportedReason: '',
    start(onEvent) {
      if (current) {
        release(current);
      }
      run(onEvent);
    },
    stop() {
      if (current) {
        release(current);
      }
    },
  };
}

function toCode(error: string): SpeechErrorCode {
  switch (error) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'denied';
    case 'audio-capture':
      return 'unavailable';
    case 'network':
      return 'network';
    default:
      return 'failed';
  }
}

function browserRecognition(): RecognitionConstructor | null {
  const scope = globalThis as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

function resolveProvider(): SpeechProvider {
  if (Platform.OS !== 'web') {
    return unsupported;
  }
  const Recognition = browserRecognition();
  if (!Recognition) {
    return {
      ...unsupported,
      unsupportedReason:
        'This browser cannot transcribe speech. Try Chrome or Edge, or type the entries instead.',
    };
  }
  return createWebProvider(Recognition);
}

export const speech: SpeechProvider = resolveProvider();
