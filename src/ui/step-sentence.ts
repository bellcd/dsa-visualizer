import type { Step } from '../trace/index.js';

function slot(target: string, index: number): string {
  return `${target}[${index}]`;
}

function valueAt(step: Step, target: string, index: number): number {
  const structure = step.state[target];
  if (structure === undefined || structure.kind !== 'array') {
    throw new Error(`${target} is not an array`);
  }
  const item = structure.items[index];
  if (item === undefined) {
    throw new RangeError(`${slot(target, index)} is out of range`);
  }
  return item.value;
}

function comparison(result: -1 | 0 | 1): string {
  if (result < 0) return 'less than';
  if (result > 0) return 'greater than';
  return 'equal to';
}

export function stepSentence(step: Step): string {
  if (step.note !== undefined) return step.note;
  const { operation } = step;
  switch (operation.op) {
    case 'init':
      return 'Start with the input as given.';
    case 'compare': {
      const { target, i, j, result } = operation;
      return `Compare ${slot(target, i)} (${valueAt(step, target, i)}) with ${slot(target, j)} (${valueAt(step, target, j)}): the first is ${comparison(result)} the second.`;
    }
    case 'compareValue': {
      const { target, i, value, result } = operation;
      return `Compare ${slot(target, i)} (${valueAt(step, target, i)}) with ${value}: it is ${comparison(result)} ${value}.`;
    }
    case 'swap':
      return `Swap ${slot(operation.target, operation.i)} and ${slot(operation.target, operation.j)}.`;
    case 'set':
      return `Set ${slot(operation.target, operation.i)} to ${operation.value}, replacing ${operation.prev}.`;
    case 'mark':
      return 'Move the marks.';
    case 'done':
      return 'Done.';
  }
}
