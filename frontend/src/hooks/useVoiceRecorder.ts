import { useCallback, useEffect, useRef, useState } from 'react';

interface UseVoiceRecorderReturn {
  isRecording: boolean;
  audioLevels: number[];
  usingDemoFallback: boolean;
  startRecording: () => Promise<boolean>;
  stopRecording: () => Promise<Blob | null>;
  cancelRecording: () => void;
}

const DEFAULT_BARS = [0.2, 0.3, 0.25, 0.4, 0.3, 0.25, 0.2];

export function useVoiceRecorder(): UseVoiceRecorderReturn {
  const [isRecording, setIsRecording] = useState(false);
  const [audioLevels, setAudioLevels] = useState<number[]>(DEFAULT_BARS);
  const [usingDemoFallback, setUsingDemoFallback] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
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

  const startRecording = useCallback(async (): Promise<boolean> => {
    chunksRef.current = [];
    setIsRecording(true);

    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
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
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
        // If microphone permission is unavailable/denied in browser, use demo fallback so UI remains testable
        startFallbackLevels();
        return true;
      }
    }

    startFallbackLevels();
    return true;
  }, [startFallbackLevels]);

  const stopRecording = useCallback(async (): Promise<Blob | null> => {
    setIsRecording(false);
    const recorder = mediaRecorderRef.current;

    if (recorder && recorder.state !== 'inactive') {
      const blob = await new Promise<Blob | null>((resolve) => {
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
      return blob;
    }

    cleanupAudio();
    return null;
  }, [cleanupAudio]);

  const cancelRecording = useCallback(() => {
    setIsRecording(false);
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
    cleanupAudio();
  }, [cleanupAudio]);

  return {
    isRecording,
    audioLevels,
    usingDemoFallback,
    startRecording,
    stopRecording,
    cancelRecording,
  };
}
