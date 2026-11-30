import { Platform } from 'react-native';

/**
 * Speech-to-text behind one small interface. The web build uses the browser's
 * Web Speech API. Native builds report it as unsupported for now. A cloud or
 * on-device provider can replace either implementation without touching screens.
 */
export type SpeechErrorCode = 'denied' | 'unavailable' | 'network' | 'unsupported' | 'failed';

export type SpeechEvent = { type: 'final'; text: string } | { type: 'error'; code: SpeechErrorCode };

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

function createWebProvider(Recognition: RecognitionConstructor): SpeechProvider {
  let recognition: RecognitionLike | null = null;
  let listening = false;

  function attach(onEvent: (event: SpeechEvent) => void) {
    const instance = new Recognition();
    instance.lang = 'en-US';
    instance.continuous = true;
    instance.interimResults = false;

    instance.onresult = event => {
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) {
          onEvent({ type: 'final', text: result[0].transcript });
        }
      }
    };

    instance.onerror = event => {
      if (!listening) {
        return;
      }
      // Silence and deliberate stops are not failures.
      if (event.error === 'no-speech' || event.error === 'aborted') {
        return;
      }
      listening = false;
      onEvent({ type: 'error', code: toCode(event.error) });
    };

    // The browser ends recognition after pauses, so keep it going while the speaker is still on.
    instance.onend = () => {
      if (listening) {
        instance.start();
      }
    };

    return instance;
  }

  return {
    supported: true,
    unsupportedReason: '',
    start(onEvent) {
      recognition?.stop();
      listening = true;
      recognition = attach(onEvent);
      try {
        recognition.start();
      } catch {
        listening = false;
        onEvent({ type: 'error', code: 'failed' });
      }
    },
    stop() {
      listening = false;
      recognition?.stop();
      recognition = null;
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
