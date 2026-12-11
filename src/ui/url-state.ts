import type { FormTexts } from './input-form.js';

type UrlState = {
  algorithmId: string | undefined;
  texts: FormTexts | undefined;
  seed: number | undefined;
  stepIndex: number | undefined;
};

function readTexts(raw: string | null): FormTexts | undefined {
  if (raw === null) return undefined;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return undefined;
    const entries = Object.entries(parsed);
    if (!entries.every(([, value]) => typeof value === 'string')) {
      return undefined;
    }
    return Object.fromEntries(entries);
  } catch {
    return undefined;
  }
}

function readInteger(raw: string | null): number | undefined {
  if (raw === null || !/^\d+$/.test(raw)) return undefined;
  return Number(raw);
}

function stepIndexFromNumber(stepNumber: number | undefined) {
  return stepNumber === undefined ? undefined : Math.max(0, stepNumber - 1);
}

export function parseUrlState(search: string): UrlState {
  const params = new URLSearchParams(search);
  return {
    algorithmId: params.get('alg') ?? undefined,
    texts: readTexts(params.get('input')),
    seed: readInteger(params.get('seed')),
    stepIndex: stepIndexFromNumber(readInteger(params.get('step'))),
  };
}

export function buildSearch(params: {
  currentSearch: string;
  algorithmId: string;
  texts: FormTexts;
  seed: number;
  stepIndex: number;
}): string {
  const query = new URLSearchParams(params.currentSearch);
  query.set('alg', params.algorithmId);
  query.set('input', JSON.stringify(params.texts));
  query.set('seed', `${params.seed}`);
  query.set('step', `${params.stepIndex + 1}`);
  return `?${query.toString()}`;
}
