"use client";

import { Mic } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface AIVoiceInputProps {
  onStart?: () => void;
  onStop?: (duration: number) => void;
  visualizerBars?: number;
  demoMode?: boolean;
  demoInterval?: number;
  className?: string;
}

export function AIVoiceInput({
  onStart,
  onStop,
  visualizerBars = 48,
  demoMode = false,
  demoInterval = 3000,
  className
}: AIVoiceInputProps) {
  const [submitted, setSubmitted] = useState(false);
  const [time, setTime] = useState(0);
  const [isClient, setIsClient] = useState(false);
  const [isDemo, setIsDemo] = useState(demoMode);

  const wasSubmittedRef = useRef(false);
  const timeRef = useRef(0);
  const onStartRef = useRef(onStart);
  const onStopRef = useRef(onStop);

  useEffect(() => {
    onStartRef.current = onStart;
    onStopRef.current = onStop;
  }, [onStart, onStop]);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    let intervalId: NodeJS.Timeout | undefined;

    if (submitted) {
      wasSubmittedRef.current = true;
      timeRef.current = 0;
      onStartRef.current?.();
      intervalId = setInterval(() => {
        setTime((t) => {
          const next = t + 1;
          timeRef.current = next;
          return next;
        });
      }, 1000);
    } else if (wasSubmittedRef.current) {
      wasSubmittedRef.current = false;
      onStopRef.current?.(timeRef.current);
      setTime(0);
      timeRef.current = 0;
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [submitted]);

  useEffect(() => {
    if (!isDemo) return;

    let timeoutId: NodeJS.Timeout;
    const runAnimation = () => {
      setSubmitted(true);
      timeoutId = setTimeout(() => {
        setSubmitted(false);
        timeoutId = setTimeout(runAnimation, 1000);
      }, demoInterval);
    };

    const initialTimeout = setTimeout(runAnimation, 100);
    return () => {
      clearTimeout(timeoutId);
      clearTimeout(initialTimeout);
    };
  }, [isDemo, demoInterval]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleClick = () => {
    if (isDemo) {
      setIsDemo(false);
      setSubmitted(false);
    } else {
      setSubmitted((prev) => !prev);
    }
  };

  return (
    <div className={cn("w-full py-3", className)}>
      <div className="relative max-w-xl w-full mx-auto flex items-center flex-col gap-2">
        <button
          className={cn(
            "group w-16 h-16 rounded-2xl flex items-center justify-center transition-all border",
            submitted
              ? "bg-emerald-500/20 border-emerald-400/60 shadow-[0_0_24px_rgba(16,185,129,0.3)]"
              : "bg-emerald-500/10 border-emerald-500/35 hover:bg-emerald-500/20 hover:border-emerald-400/60"
          )}
          type="button"
          onClick={handleClick}
          aria-pressed={submitted}
          aria-label={submitted ? "Stop recording" : "Tap to speak"}
        >
          {submitted ? (
            <div
              className="w-5 h-5 rounded-sm animate-spin bg-emerald-300 cursor-pointer pointer-events-auto"
              style={{ animationDuration: "3s" }}
            />
          ) : (
            <Mic className="w-7 h-7 text-emerald-300 group-hover:scale-105 transition-transform" />
          )}
        </button>

        {submitted && (
          <span className="font-mono text-xs text-emerald-300 tabular-nums">
            {formatTime(time)}
          </span>
        )}

        <div className="h-4 w-full max-w-64 flex items-center justify-center gap-0.5 overflow-hidden">
          {[...Array(visualizerBars)].map((_, i) => (
            <div
              key={i}
              className={cn(
                "w-0.5 rounded-full transition-all duration-300",
                submitted
                  ? "bg-emerald-400/80 animate-pulse"
                  : "bg-white/15 h-1"
              )}
              style={
                submitted && isClient
                  ? {
                      height: `${20 + Math.random() * 80}%`,
                      animationDelay: `${i * 0.05}s`,
                    }
                  : undefined
              }
            />
          ))}
        </div>

        <p className="h-4 text-xs font-medium text-zinc-300">
          {submitted ? "Sun rahe hain... Tap to stop" : "Tap mic to speak"}
        </p>
      </div>
    </div>
  );
}
