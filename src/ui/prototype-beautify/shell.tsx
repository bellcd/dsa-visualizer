/// <reference types="vite/client" />
// PROTOTYPE, throw away: hosts the App with a ?variant= switcher bar.
import { type ComponentProps, useEffect, useRef, useState } from 'react';
import { App } from '../app.js';
import { VARIANTS, type VariantKey } from './layouts.js';

const KEYS: VariantKey[] = [
  'current',
  'studio-focus',
  'studio',
  'editorial',
  'console',
  'focus',
];

function readVariant(): VariantKey {
  const key = new URLSearchParams(location.search).get('variant');
  return KEYS.find((entry) => entry === key) ?? 'studio-focus';
}

function writeVariant(search: string, variant: VariantKey): string {
  const query = new URLSearchParams(search);
  query.set('variant', variant);
  return `?${query.toString()}`;
}

function Switcher(props: {
  current: VariantKey;
  onChange: (next: VariantKey) => void;
}) {
  const { current, onChange } = props;
  const index = KEYS.indexOf(current);
  const cycle = (by: number) =>
    onChange(KEYS[(index + by + KEYS.length) % KEYS.length] ?? 'current');
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLElement && target.isContentEditable)
      ) {
        return;
      }
      if (event.key === '[') cycle(-1);
      if (event.key === ']') cycle(1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });
  return (
    <div className="proto-switcher" role="toolbar" aria-label="Design variants">
      <button
        type="button"
        onClick={() => cycle(-1)}
        aria-label="Previous design"
      >
        ‹
      </button>
      <span>
        {index + 1}/{KEYS.length} · {VARIANTS[current].name}
        <small> [ ] to cycle</small>
      </span>
      <button type="button" onClick={() => cycle(1)} aria-label="Next design">
        ›
      </button>
    </div>
  );
}

export function PrototypeShell(props: ComponentProps<typeof App>) {
  const [variant, setVariant] = useState(readVariant);
  const variantRef = useRef(variant);
  variantRef.current = variant;
  const change = (next: VariantKey) => {
    setVariant(next);
    history.replaceState(
      undefined,
      '',
      `${location.pathname}${writeVariant(location.search, next)}`,
    );
  };
  return (
    <>
      <App
        {...props}
        variant={variant === 'current' ? undefined : variant}
        onSearchChange={(search) =>
          props.onSearchChange(writeVariant(search, variantRef.current))
        }
      />
      {import.meta.env.DEV ? (
        <Switcher current={variant} onChange={change} />
      ) : null}
    </>
  );
}
