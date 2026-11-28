interface WaveformProps {
  levels: number[];
}

export function Waveform({ levels }: WaveformProps) {
  return (
    <div className="waveform" aria-hidden="true">
      {levels.map((level, index) => {
        const heightPx = Math.round(8 + level * 24);
        return (
          <span
            key={index}
            className="waveform-bar"
            style={{ height: `${heightPx}px` }}
          />
        );
      })}
    </div>
  );
}
