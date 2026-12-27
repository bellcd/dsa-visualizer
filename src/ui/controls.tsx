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
  return (
    <section className="controls" aria-label="Playback">
      <div className="buttons">
        <button type="button" onClick={playback.reset}>
          Reset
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
      </div>
      <input
        type="range"
        aria-label="Scrubber"
        min={0}
        max={stepCount - 1}
        value={stepIndex}
        onChange={(event) => playback.jumpTo(Number(event.target.value))}
      />
      <output aria-label="Step counter">{`${stepIndex + 1} / ${stepCount}`}</output>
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
    </section>
  );
}
