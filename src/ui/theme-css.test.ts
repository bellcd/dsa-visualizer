import { expect, test } from 'vitest';
import { LABEL_FONT_SIZE } from './step-layout.js';
import themeCss from './theme.css?raw';

test('the step layout label font size equals the font size theme.css gives svg.step', () => {
  const rule = /^svg\.step \{([^}]*)\}/m.exec(themeCss);
  if (rule === null)
    throw new Error('theme.css has no top-level svg.step rule');
  const [, ruleBody = ''] = rule;
  const fontSize = /font-size:\s*([\d.]+)px/.exec(ruleBody);
  if (fontSize === null) throw new Error('svg.step sets no font-size in px');
  const [, fontSizePx = ''] = fontSize;
  expect(LABEL_FONT_SIZE).toBe(Number(fontSizePx));
});
