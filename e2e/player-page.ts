import type { Locator, Page } from '@playwright/test';

export const DEMO_SWAP = '?fixtures&alg=demo-swap';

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
