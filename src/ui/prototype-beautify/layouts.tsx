// PROTOTYPE, throw away: four page designs for the visualizer, picked with
// ?variant= on the existing page. Each layout arranges the same blocks.
import { type ReactNode, useEffect } from 'react';
import './styles.css';

export type Blocks = {
  picker: ReactNode;
  form: ReactNode;
  player: ReactNode;
  complexity: ReactNode;
  theme: ReactNode;
};

type LayoutProps = { algorithmName: string; blocks: Blocks };

function Studio({ algorithmName, blocks }: LayoutProps) {
  return (
    <div className="proto studio">
      <aside className="studio-sidebar">
        <div className="studio-brand">
          <span className="studio-logo" aria-hidden="true" />
          DSA visualizer
        </div>
        {blocks.picker}
        <div className="studio-theme">{blocks.theme}</div>
      </aside>
      <main className="studio-main">
        <header className="studio-header">
          <p className="studio-eyebrow">Algorithm</p>
          <h1>{algorithmName}</h1>
        </header>
        <section className="studio-card studio-input">{blocks.form}</section>
        <section className="studio-card studio-stage">{blocks.player}</section>
        {blocks.complexity === null ? null : (
          <section className="studio-card">{blocks.complexity}</section>
        )}
      </main>
    </div>
  );
}

function Editorial({ algorithmName, blocks }: LayoutProps) {
  return (
    <div className="proto editorial">
      <main>
        <header className="ed-masthead">
          <p className="ed-kicker">The DSA visualizer</p>
          <h1>{algorithmName}</h1>
          <div className="ed-theme">{blocks.theme}</div>
        </header>
        <div className="ed-tabs">{blocks.picker}</div>
        <figure className="ed-figure">{blocks.player}</figure>
        <div className="ed-columns">
          <section className="ed-input">
            <h2>Try your own input</h2>
            {blocks.form}
          </section>
          <aside className="ed-aside">{blocks.complexity}</aside>
        </div>
      </main>
    </div>
  );
}

function Console({ algorithmName, blocks }: LayoutProps) {
  return (
    <div className="proto console">
      <header className="console-bar">
        <span className="console-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="console-path">
          dsa-visualizer / <b>{algorithmName}</b>
        </span>
        <span className="console-theme">{blocks.theme}</span>
      </header>
      <aside className="console-left">
        <p className="console-heading">EXPLORER</p>
        {blocks.picker}
      </aside>
      <main className="console-center">{blocks.player}</main>
      <aside className="console-right">
        <section>
          <p className="console-heading">INPUT</p>
          {blocks.form}
        </section>
        <section>{blocks.complexity}</section>
      </aside>
    </div>
  );
}

function Focus({ algorithmName, blocks }: LayoutProps) {
  return (
    <div className="proto focus">
      <header className="focus-top">
        <details className="focus-picker">
          <summary>
            <span className="focus-label">Algorithm</span>
            {algorithmName}
          </summary>
          <div className="focus-menu">{blocks.picker}</div>
        </details>
        {blocks.theme}
      </header>
      <main className="focus-stage">{blocks.player}</main>
      <div className="focus-drawers">
        <details open>
          <summary>Input</summary>
          {blocks.form}
        </details>
        <details>
          <summary>Complexity</summary>
          {blocks.complexity}
        </details>
      </div>
    </div>
  );
}

function StudioFocus({ algorithmName, blocks }: LayoutProps) {
  return (
    <div className="proto studio blend">
      <aside className="studio-sidebar">
        <div className="studio-brand">
          <span className="studio-logo" aria-hidden="true" />
          DSA visualizer
        </div>
        {blocks.picker}
        <div className="studio-theme">{blocks.theme}</div>
      </aside>
      <main className="studio-main">
        <header className="studio-header">
          <p className="studio-eyebrow">Algorithm</p>
          <h1>{algorithmName}</h1>
        </header>
        <section className="focus-stage">{blocks.player}</section>
        <div className="focus-drawers">
          <details open>
            <summary>Input</summary>
            {blocks.form}
          </details>
          {blocks.complexity === null ? null : (
            <details open>
              <summary>Complexity</summary>
              {blocks.complexity}
            </details>
          )}
        </div>
      </main>
    </div>
  );
}

export const VARIANTS = {
  current: { name: 'Current design', Layout: undefined },
  'studio-focus': { name: 'Studio + Focus', Layout: StudioFocus },
  studio: { name: 'Studio', Layout: Studio },
  editorial: { name: 'Editorial', Layout: Editorial },
  console: { name: 'Console', Layout: Console },
  focus: { name: 'Focus', Layout: Focus },
};

export type VariantKey = keyof typeof VARIANTS;

export function PrototypeLayout(props: {
  variant: string;
  algorithmName: string;
  blocks: Blocks;
}) {
  const { variant, algorithmName, blocks } = props;
  useEffect(() => {
    document.documentElement.dataset.variant = variant;
    return () => {
      delete document.documentElement.dataset.variant;
    };
  }, [variant]);
  const entry = Object.entries(VARIANTS).find(([key]) => key === variant);
  const Layout = entry?.[1].Layout ?? Studio;
  return <Layout algorithmName={algorithmName} blocks={blocks} />;
}
