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

  get player(): Locator {
    return this.page.getByRole('region', { name: 'Player' });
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

  async flipDurations(): Promise<number[]> {
    return this.page.evaluate<number[]>(() =>
      Reflect.get(window, 'flipDurations'),
    );
  }
}
