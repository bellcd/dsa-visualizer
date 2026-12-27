import type { Playback } from './use-playback.js';

function speedOptions() {
  return [0.5, 1, 2, 4];
}

export function Controls(props: {
  playback: Playback;
  stepIndex: number;
  stepCount: number;
}) {
  const { playback, stepIndex, stepCount } = props;
  const lastIndex = stepCount - 1;
  return (
    <>
      <div className="controls">
        <button type="button" onClick={() => playback.jumpTo(0)}>
          First
        </button>
        <button type="button" onClick={playback.back}>
          Back
        </button>
        <button type="button" className="play" onClick={playback.togglePlaying}>
          {playback.playing ? 'Pause' : 'Play'}
        </button>
        <button type="button" onClick={playback.forward}>
          Forward
        </button>
        <button type="button" onClick={() => playback.jumpTo(lastIndex)}>
          Last
        </button>
        <output aria-label="Step counter">{`${stepIndex + 1} / ${stepCount}`}</output>
      </div>
      <input
        type="range"
        aria-label="Scrubber"
        min={0}
        max={lastIndex}
        value={stepIndex}
        onChange={(event) => playback.jumpTo(Number(event.target.value))}
      />
      <label>
        Speed
        <select
          value={playback.speed}
          onChange={(event) => playback.setSpeed(Number(event.target.value))}
        >
          {speedOptions().map((option) => (
            <option key={option} value={option}>
              {`${option}×`}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
