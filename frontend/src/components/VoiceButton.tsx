import { Mic, Radio } from 'lucide-react';
import { KeyboardEvent } from 'react';

interface VoiceButtonProps {
  isListening: boolean;
  disabled?: boolean;
  onPressStart: () => void;
  onPressEnd: () => void;
}

export function VoiceButton({
  isListening,
  disabled = false,
  onPressStart,
  onPressEnd,
}: VoiceButtonProps) {
  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !disabled) {
      e.preventDefault();
      if (!isListening) {
        onPressStart();
      }
    }
  };

  const handleKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === ' ' || e.key === 'Enter') && !disabled) {
      e.preventDefault();
      if (isListening) {
        onPressEnd();
      }
    }
  };

  return (
    <div className="voice-mic-wrapper">
      <span
        className={`voice-mic-ring ${isListening ? 'is-listening' : ''}`}
        aria-hidden="true"
      />
      <button
        type="button"
        className={`voice-mic-btn ${isListening ? 'is-listening' : ''}`}
        disabled={disabled}
        onPointerDown={(e) => {
          if (disabled) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          onPressStart();
        }}
        onPointerUp={() => {
          if (isListening) onPressEnd();
        }}
        onPointerCancel={() => {
          if (isListening) onPressEnd();
        }}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        aria-pressed={isListening}
        aria-label={
          isListening
            ? 'Sun rahe hain. Release to stop recording.'
            : 'Bolkar likhein. Press and hold to speak.'
        }
      >
        {isListening ? (
          <Radio size={34} strokeWidth={2.2} aria-hidden="true" />
        ) : (
          <Mic size={34} strokeWidth={2.1} aria-hidden="true" />
        )}
        <span className="voice-mic-badge">
          {isListening ? 'Listening' : 'Hold'}
        </span>
      </button>
    </div>
  );
}
