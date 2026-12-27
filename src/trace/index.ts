export { InputError, TraceLimitExceeded } from './errors.js';
export {
  type FormField,
  formFields,
  type InputField,
  validateInput,
} from './input.js';
export { slotsTouched, statsAfterStep } from './operations.js';
export {
  type AlgorithmDef,
  type ClarifyingQuestion,
  type Complexity,
  type ComplexityEntry,
  type EdgeCase,
  trace,
} from './trace.js';
export {
  type ArrayHandle,
  type ArrayTracer,
  MAX_STEPS,
  seededRng,
} from './tracer.js';
export type {
  ActiveCall,
  Call,
  Item,
  Marks,
  Operation,
  PausedFrame,
  State,
  Step,
  Structure,
  Trace,
  VarValue,
} from './types.js';
