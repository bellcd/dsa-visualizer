import type { Locator, Page } from '@playwright/test';

export const DEMO_SWAP = '?fixtures&alg=demo-swap';

export const DESKTOP = { width: 1280, height: 800 };
export const PHONE = { width: 375, height: 667 };
export const MIN_READABLE_PX = 11;

export type Box = {
  name: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
};

export type DrawnStep = {
  drawing: Box;
  labels: Array<Box & { fontPx: number }>;
  arrows: Box[];
  pointerCount: number;
  scrolling: string[];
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

  chartBar(params: { algorithm: string; number: number }): Locator {
    return this.page
      .getByRole('group', { name: `${params.algorithm}, step` })
      .locator('.bar-fill')
      .nth(params.number - 1);
  }

  // NOTE: one call for the whole walk because a round trip per step is too slow.
  async walkChart(): Promise<DrawnStep[]> {
    return this.controls.evaluate(async (controls) => {
      function boxOf(element: Element) {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        const text = element.textContent || element.parentElement?.textContent;
        const name = `${element.getAttribute('class')} "${text}"`;
        return { name, left, right, top, bottom };
      }

      function scrolls(element: Element): boolean {
        return (
          element.scrollWidth > element.clientWidth ||
          element.scrollHeight > element.clientHeight
        );
      }

      function drawnStep(): DrawnStep {
        const svg = document.querySelector<SVGSVGElement>('svg.step');
        const matrix = svg?.getScreenCTM();
        const column = svg?.closest('.chart-column');
        if (!svg || !matrix || !column) throw new Error('no chart is drawn');
        const { a: scale, e: left, f: top } = matrix;
        // NOTE: the svg's own box keeps its size when the chart inside it is rescaled.
        const { width, height } = svg.viewBox.baseVal;
        return {
          drawing: {
            name: 'drawing',
            left,
            right: left + width * scale,
            top,
            bottom: top + height * scale,
          },
          labels: Array.from(svg.querySelectorAll('text'), (text) => ({
            ...boxOf(text),
            fontPx: Number.parseFloat(getComputedStyle(text).fontSize) * scale,
          })),
          arrows: Array.from(svg.querySelectorAll('.arrow'), boxOf),
          pointerCount: svg.querySelectorAll('.pointer-label').length,
          scrolling: [
            ...(scrolls(document.documentElement) ? ['page'] : []),
            ...(scrolls(column) ? ['chart column'] : []),
          ],
        };
      }

      const counter = controls.querySelector('output');
      const forward = Array.from(controls.querySelectorAll('button')).find(
        (button) => button.textContent === 'Forward',
      );
      if (forward === undefined) throw new Error('no Forward button');
      const steps: DrawnStep[] = [];
      for (let number = 1; ; number++) {
        const shown = counter?.textContent;
        if (!shown?.startsWith(`${number} / `)) {
          throw new Error(`expected step ${number}, the counter says ${shown}`);
        }
        steps.push(drawnStep());
        if (shown === `${number} / ${number}`) return steps;
        forward.click();
        // NOTE: React draws the next step in a microtask.
        await Promise.resolve();
      }
    });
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
