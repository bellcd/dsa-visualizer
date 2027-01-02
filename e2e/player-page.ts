import type { Locator, Page } from '@playwright/test';

export const DEMO_SWAP = '?fixtures&alg=demo-swap';

export const DESKTOP = { width: 1280, height: 800 };
export const PHONE = { width: 375, height: 667 };
export const MIN_READABLE_PX = 11;

type ChartWalk = {
  problems: string[];
  sizes: string[];
};

export class PlayerPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async open(search: string) {
    await this.page.goto(`/${search}`);
  }

  get counter(): Locator {
    return this.page.getByRole('status', { name: 'Step counter' });
  }

  get step(): Locator {
    return this.page.locator('[role="group"][aria-label^="Demo: swap, step"]');
  }

  get linearSearchStep(): Locator {
    return this.page.locator(
      '[role="group"][aria-label^="Linear search, step"]',
    );
  }

  button(name: string): Locator {
    return this.page.getByRole('button', { name, exact: true });
  }

  get scrubber(): Locator {
    return this.page.getByRole('slider', { name: 'Scrubber' });
  }

  get speed(): Locator {
    return this.page.getByLabel('Speed');
  }

  get values(): Locator {
    return this.page.getByRole('textbox', { name: 'values' });
  }

  get seed(): Locator {
    return this.page.getByRole('spinbutton', { name: 'Seed' });
  }

  get error(): Locator {
    return this.page.getByRole('alert');
  }

  get controls(): Locator {
    return this.page.getByRole('region', { name: 'Playback' });
  }

  get sentence(): Locator {
    return this.page.locator('.sentence');
  }

  tab(name: string): Locator {
    return this.page.getByRole('tab', { name, exact: true });
  }

  // NOTE: steps inside the page because a round trip per step is too slow for traces of a thousand steps.
  async walkChart(): Promise<ChartWalk> {
    return this.controls.evaluate(async (controls, minTextPx) => {
      const TOLERANCE_PX = 0.5;
      // NOTE: a text's box has room above and below its glyphs, which can touch a neighbor without looking wrong.
      const BLANK_SHARE = 0.2;
      const firstSteps = new Map<string, number>();
      const sizes = new Set<string>();

      function report(problem: string, step: number) {
        if (!firstSteps.has(problem)) firstSteps.set(problem, step);
      }

      function textBox(text: SVGTextElement) {
        const { left, right, top, bottom, height } =
          text.getBoundingClientRect();
        const blank = height * BLANK_SHARE;
        return {
          name: `${text.getAttribute('class')} "${text.textContent}"`,
          left,
          right,
          top: top + blank,
          bottom: bottom - blank,
        };
      }

      function arrowBox(arrow: Element) {
        const { left, right, top, bottom } = arrow.getBoundingClientRect();
        return { name: 'an arrow', left, right, top, bottom };
      }

      function measure(step: number) {
        const svg = document.querySelector<SVGSVGElement>('svg.step');
        const scale = svg?.getScreenCTM()?.a;
        if (!svg || scale === undefined) throw new Error('no chart drawn');
        const drawing = svg.getBoundingClientRect();
        // NOTE: the svg element keeps its box while the chart inside it is rescaled to fit, so the box would hide a resize.
        const { width, height } = svg.viewBox.baseVal;
        sizes.add(`${Math.round(width * scale)}×${Math.round(height * scale)}`);
        const texts = Array.from(svg.querySelectorAll('text'));
        const labels = texts.map(textBox);
        const arrows = Array.from(svg.querySelectorAll('.arrow'), arrowBox);
        labels.forEach((label, index) => {
          for (const other of [...labels.slice(index + 1), ...arrows]) {
            const across =
              Math.min(label.right, other.right) -
              Math.max(label.left, other.left);
            const down =
              Math.min(label.bottom, other.bottom) -
              Math.max(label.top, other.top);
            if (Math.min(across, down) > TOLERANCE_PX) {
              report(`${label.name} overlaps ${other.name}`, step);
            }
          }
          const sticksOut = Math.max(
            drawing.left - label.left,
            label.right - drawing.right,
            drawing.top - label.top,
            label.bottom - drawing.bottom,
          );
          if (sticksOut > TOLERANCE_PX) {
            report(`${label.name} leaves the drawing`, step);
          }
        });
        for (const text of texts) {
          const px = Number.parseFloat(getComputedStyle(text).fontSize) * scale;
          if (px < minTextPx) {
            report(`${text.getAttribute('class')} is ${px.toFixed(1)}px`, step);
          }
        }
        const { scrollWidth, scrollHeight } = document.documentElement;
        if (scrollWidth > innerWidth || scrollHeight > innerHeight) {
          report('the page scrolls', step);
        }
      }

      const counter = controls.querySelector('output');
      const forward = Array.from(controls.querySelectorAll('button')).find(
        (button) => button.textContent === 'Forward',
      );
      for (let step = 1; ; step++) {
        const shown = counter?.textContent;
        if (!shown?.startsWith(`${step} / `)) {
          throw new Error(`expected step ${step}, the counter says ${shown}`);
        }
        measure(step);
        if (shown === `${step} / ${step}`) break;
        forward?.click();
        // NOTE: React draws the next step in a microtask.
        await Promise.resolve();
      }
      return {
        problems: Array.from(
          firstSteps,
          ([problem, step]) => `step ${step}: ${problem}`,
        ),
        sizes: Array.from(sizes),
      };
    }, MIN_READABLE_PX);
  }

  queryParam(name: string): string | null {
    return new URL(this.page.url()).searchParams.get(name);
  }

  async recordFlipDurations() {
    await this.page.addInitScript(() => {
      const durations: number[] = [];
      Reflect.set(window, 'flipDurations', durations);
      const original = Element.prototype.animate;
      Element.prototype.animate = function (keyframes, options) {
        if (
          typeof options === 'object' &&
          typeof options.duration === 'number'
        ) {
          durations.push(options.duration);
        }
        return original.call(this, keyframes, options);
      };
    });
  }

  async recordAnimatedRanges() {
    await this.page.addInitScript(() => {
      const animated: Array<{ part: string; range: string | null }> = [];
      Reflect.set(window, 'animatedRanges', animated);
      const original = Element.prototype.animate;
      Element.prototype.animate = function (keyframes, options) {
        for (const part of ['range-band', 'range-label']) {
          if (this.classList.contains(part)) {
            animated.push({ part, range: this.getAttribute('data-range') });
          }
        }
        return original.call(this, keyframes, options);
      };
    });
  }

  async animatedRanges(): Promise<
    Array<{ part: string; range: string | null }>
  > {
    return this.page.evaluate<Array<{ part: string; range: string | null }>>(
      () => Reflect.get(window, 'animatedRanges'),
    );
  }

  async flipDurations(): Promise<number[]> {
    return this.page.evaluate<number[]>(() =>
      Reflect.get(window, 'flipDurations'),
    );
  }
}
