import { useCallback, useEffect, useRef, useState } from 'react';

export type SpeechLanguage = 'hi-IN' | 'en-IN' | 'kn-IN' | 'ta-IN';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

interface StopRecordingResult {
  audioBlob: Blob | null;
  transcript: string;
}

interface UseVoiceRecorderReturn {
  isRecording: boolean;
  audioLevels: number[];
  liveTranscript: string;
  speechSupported: boolean;
  usingDemoFallback: boolean;
  startRecording: (language?: SpeechLanguage) => Promise<boolean>;
  stopRecording: () => Promise<StopRecordingResult>;
  cancelRecording: () => void;
}

const DEFAULT_BARS = [0.2, 0.3, 0.25, 0.4, 0.3, 0.25, 0.2];

export function useVoiceRecorder(): UseVoiceRecorderReturn {
  const [isRecording, setIsRecording] = useState(false);
  const [audioLevels, setAudioLevels] = useState<number[]>(DEFAULT_BARS);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [usingDemoFallback, setUsingDemoFallback] = useState(false);
  const speechSupported = Boolean(getSpeechRecognitionCtor());

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const transcriptRef = useRef('');
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const fallbackIntervalRef = useRef<number | null>(null);

  const cleanupAudio = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (fallbackIntervalRef.current !== null) {
      window.clearInterval(fallbackIntervalRef.current);
      fallbackIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
    }
    mediaRecorderRef.current = null;
    setAudioLevels(DEFAULT_BARS);
  }, []);

  useEffect(() => {
    return () => cleanupAudio();
  }, [cleanupAudio]);

  const startFallbackLevels = useCallback(() => {
    setUsingDemoFallback(true);
    fallbackIntervalRef.current = window.setInterval(() => {
      setAudioLevels(
        Array.from({ length: 7 }, () => 0.22 + Math.random() * 0.72),
      );
    }, 95);
  }, []);

  const startSpeechDictation = useCallback((language: SpeechLanguage) => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    try {
      const recognition = new Ctor();
      recognition.lang = language;
      recognition.continuous = true;
      recognition.interimResults = true;

      let committed = '';
      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res[0]?.transcript ?? '';
          if (res.isFinal) {
            committed += `${text} `;
          } else {
            interim += text;
          }
        }
        const combined = `${committed}${interim}`.trim();
        transcriptRef.current = combined;
        setLiveTranscript(combined);
      };

      recognition.onerror = () => {
        // Keep MediaRecorder/demo fallback working seamlessly
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      recognitionRef.current = null;
    }
  }, []);

  const startRecording = useCallback(
    async (language: SpeechLanguage = 'hi-IN'): Promise<boolean> => {
      chunksRef.current = [];
      transcriptRef.current = '';
      setLiveTranscript('');
      setIsRecording(true);

      startSpeechDictation(language);

      if (
        typeof navigator !== 'undefined' &&
        navigator.mediaDevices?.getUserMedia &&
        typeof MediaRecorder !== 'undefined'
      ) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          streamRef.current = stream;
          setUsingDemoFallback(false);

          const recorder = new MediaRecorder(stream);
          mediaRecorderRef.current = recorder;
          recorder.ondataavailable = (e) => {
            if (e.data.size > 0) {
              chunksRef.current.push(e.data);
            }
          };
          recorder.start();

          // Live waveform from AnalyserNode
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx) {
            const audioCtx = new AudioCtx();
            audioContextRef.current = audioCtx;
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 32;
            const source = audioCtx.createMediaStreamSource(stream);
            source.connect(analyser);
            const dataArray = new Uint8Array(analyser.frequencyBinCount);

            const tick = () => {
              analyser.getByteFrequencyData(dataArray);
              const bars = Array.from({ length: 7 }, (_, i) => {
                const val = dataArray[i * 2] ?? 0;
                return Math.max(0.16, Math.min(1, val / 180));
              });
              setAudioLevels(bars);
              rafRef.current = requestAnimationFrame(tick);
            };
            tick();
          } else {
            startFallbackLevels();
          }
          return true;
        } catch {
          startFallbackLevels();
          return true;
        }
      }

      startFallbackLevels();
      return true;
    },
    [startFallbackLevels, startSpeechDictation],
  );

  const stopRecording = useCallback(async (): Promise<StopRecordingResult> => {
    setIsRecording(false);

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }

    // Brief yield so final SpeechRecognition result event can flush
    await new Promise((resolve) => setTimeout(resolve, 180));
    const capturedTranscript = transcriptRef.current.trim();

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      const audioBlob = await new Promise<Blob | null>((resolve) => {
        recorder.onstop = () => {
          const result =
            chunksRef.current.length > 0
              ? new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
              : null;
          resolve(result);
        };
        recorder.stop();
      });
      cleanupAudio();
      return { audioBlob, transcript: capturedTranscript };
    }

    cleanupAudio();
    return { audioBlob: null, transcript: capturedTranscript };
  }, [cleanupAudio]);

  const cancelRecording = useCallback(() => {
    setIsRecording(false);
    transcriptRef.current = '';
    setLiveTranscript('');
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
    cleanupAudio();
  }, [cleanupAudio]);

  return {
    isRecording,
    audioLevels,
    liveTranscript,
    speechSupported,
    usingDemoFallback,
    startRecording,
    stopRecording,
    cancelRecording,
  };
}
