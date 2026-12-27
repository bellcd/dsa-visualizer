import type { AlgorithmGroup, AnyAlgorithmDef } from '../algorithms/index.js';

export function AlgorithmPicker(props: {
  groups: readonly AlgorithmGroup[];
  currentId: string | undefined;
  onPick: (def: AnyAlgorithmDef) => void;
}) {
  const { groups, currentId, onPick } = props;
  return (
    <select
      className="algorithm-picker"
      aria-label="Algorithm"
      value={currentId ?? ''}
      onChange={(event) => {
        const picked = groups
          .flatMap((group) => group.defs)
          .find((def) => def.id === event.target.value);
        if (picked !== undefined) onPick(picked);
      }}
    >
      {groups.map((group) => (
        <optgroup key={group.name} label={group.name}>
          {group.defs.map((def) => (
            <option key={def.id} value={def.id}>
              {def.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
