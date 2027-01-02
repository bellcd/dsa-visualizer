import { expect, test } from '@playwright/test';
import { type AnyAlgorithmDef, registry } from '../src/algorithms/index.js';
import { type FormField, formFields } from '../src/trace/index.js';
import { textsFromInput } from '../src/ui/input-form.js';
import { DESKTOP, PHONE, PlayerPage } from './player-page.js';

// NOTE: a sort of the long array takes about a thousand steps.
test.describe.configure({ mode: 'parallel', timeout: 60_000 });
test.use({ contextOptions: { reducedMotion: 'reduce' } });

// NOTE: value labels overlap at 1280px from about 30 items.
const LONG_ARRAY_LENGTH = 28;

function longValue(field: FormField): unknown {
  switch (field.kind) {
    case 'numberArray': {
      const values = Array.from({ length: LONG_ARRAY_LENGTH }, (_, index) =>
        index % 2 === 0
          ? Math.max(field.min, field.max - index)
          : Math.min(field.max, field.min + index),
      );
      return field.sorted ? values.toSorted((a, b) => a - b) : values;
    }
    case 'number':
      return field.min;
    case 'choice':
      return field.options[0];
  }
}

function chartsOf(def: AnyAlgorithmDef) {
  const search = `?fixtures&alg=${def.id}`;
  const fields = formFields(def.input);
  const takesLongArray = fields.some(
    (field) =>
      field.kind === 'numberArray' && field.maxItems >= LONG_ARRAY_LENGTH,
  );
  if (!takesLongArray) return [{ name: def.name, search }];
  const input = Object.fromEntries(
    fields.map((field) => [field.name, longValue(field)]),
  );
  const texts = JSON.stringify(textsFromInput(def.input, input));
  return [
    { name: def.name, search },
    {
      name: `${def.name} with ${LONG_ARRAY_LENGTH} items`,
      search: `${search}&input=${encodeURIComponent(texts)}`,
    },
  ];
}

const charts = registry.flatMap((group) => group.defs).flatMap(chartsOf);

for (const { name, search } of charts) {
  test(`at 375×667 the chart is readable on every step of ${name}`, async ({
    page,
  }) => {
    const player = new PlayerPage(page);
    await page.setViewportSize(PHONE);
    await player.open(search);
    const { problems } = await player.walkChart();
    expect(problems).toEqual([]);
  });

  test(`at 1280×800 the chart is readable and keeps its size on every step of ${name}`, async ({
    page,
  }) => {
    const player = new PlayerPage(page);
    await page.setViewportSize(DESKTOP);
    await player.open(search);
    const { problems, sizes } = await player.walkChart();
    expect(problems).toEqual([]);
    expect(sizes).toHaveLength(1);
  });
}
