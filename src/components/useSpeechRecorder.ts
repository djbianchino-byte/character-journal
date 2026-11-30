import { useCallback, useEffect, useRef, useState } from 'react';

import { addSpeech } from '../data/sessionStore';
import { speech, type SpeechErrorCode } from '../data/speech';

export type RecorderError = {
  code: SpeechErrorCode;
  speakerId: string;
  message: string;
};

/** Words still being spoken. Shown in the transcript until the final text arrives. */
export type Interim = {
  speakerId: string;
  text: string;
};

const messages: Record<SpeechErrorCode, string> = {
  denied: 'Microphone access is blocked. Allow it in your browser settings, then try again.',
  unavailable: 'No microphone was found. Connect one, then try again.',
  network: 'Transcription failed because the connection dropped. Retry, or type the entry.',
  unsupported: speech.unsupportedReason,
  failed: 'Something went wrong while listening. Retry, or type the entry.',
};

/** One microphone per device: starting a speaker stops whoever was recording before. */
export function useSpeechRecorder() {
  const [speakerId, setSpeakerId] = useState<string | null>(null);
  const [error, setError] = useState<RecorderError | null>(null);
  const [interim, setInterim] = useState<Interim | null>(null);
  const target = useRef<{ sessionId: string; speakerId: string } | null>(null);

  const stop = useCallback(() => {
    speech.stop();
    target.current = null;
    setSpeakerId(null);
    setInterim(null);
  }, []);

  const start = useCallback((nextSpeaker: string, sessionId: string) => {
    setError(null);
    if (!speech.supported) {
      setError({ code: 'unsupported', speakerId: nextSpeaker, message: speech.unsupportedReason });
      return;
    }
    target.current = { sessionId, speakerId: nextSpeaker };
    setSpeakerId(nextSpeaker);
    speech.start(event => {
      const current = target.current;
      if (event.type === 'interim') {
        if (current) {
          setInterim({ speakerId: current.speakerId, text: event.text });
        }
        return;
      }
      if (event.type === 'final') {
        setInterim(null);
        if (current) {
          addSpeech(current.sessionId, current.speakerId, event.text);
        }
        return;
      }
      target.current = null;
      setSpeakerId(null);
      setInterim(null);
      setError({ code: event.code, speakerId: nextSpeaker, message: messages[event.code] });
    });
  }, []);

  useEffect(() => () => speech.stop(), []);

  const clearError = useCallback(() => setError(null), []);

  return {
    supported: speech.supported,
    unsupportedReason: speech.unsupportedReason,
    speakerId,
    interim,
    error,
    start,
    stop,
    clearError,
  };
}
