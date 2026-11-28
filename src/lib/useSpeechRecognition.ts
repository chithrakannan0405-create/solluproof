import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [i: number]: { isFinal: boolean; 0: { transcript: string } };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export type SpeechSupport = 'checking' | 'supported' | 'unsupported';

export function useSpeechRecognition(lang: 'en' | 'ta') {
  const [support, setSupport] = useState<SpeechSupport>('checking');
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalRef = useRef('');

  useEffect(() => {
    setSupport(getRecognitionCtor() ? 'supported' : 'unsupported');
  }, []);

  const start = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setSupport('unsupported');
      return;
    }
    setError(null);
    const rec = new Ctor();
    rec.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let interimText = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) {
          finalRef.current += r[0].transcript + ' ';
        } else {
          interimText += r[0].transcript;
        }
      }
      setTranscript(finalRef.current.trim());
      setInterim(interimText);
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed') setError('Microphone access was blocked. You can allow it in your browser settings or type instead.');
      else if (e.error === 'no-speech') setError('No speech was heard. Try speaking a little louder.');
      else if (e.error !== 'aborted') setError('Voice recognition error. You can type your agreement instead.');
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
      setInterim('');
    };
    recognitionRef.current = rec;
    finalRef.current = '';
    setTranscript('');
    setInterim('');
    try {
      rec.start();
      setListening(true);
    } catch {
      setError('Could not start the microphone. You can type instead.');
      setListening(false);
    }
  }, [lang]);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    setListening(false);
    setInterim('');
  }, []);

  const reset = useCallback(() => {
    finalRef.current = '';
    setTranscript('');
    setInterim('');
    setError(null);
  }, []);

  return { support, listening, transcript, interim, error, start, stop, reset, setError };
}
