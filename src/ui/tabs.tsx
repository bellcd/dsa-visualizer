import type { ReactNode } from 'react';

export type Tab = { id: string; label: string; content: ReactNode };

export function Tabs(props: {
  tabs: Tab[];
  selectedId: string | undefined;
  onSelect: (id: string) => void;
}) {
  const { tabs, selectedId, onSelect } = props;
  const selected = tabs.find((tab) => tab.id === selectedId) ?? tabs[0];
  if (selected === undefined) return null;
  return (
    <section className="tabs">
      <div role="tablist" aria-label="Details">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={tab.id === selected.id}
            aria-controls={`panel-${tab.id}`}
            onClick={() => onSelect(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`panel-${selected.id}`}
        aria-labelledby={`tab-${selected.id}`}
        className="tab-panel"
      >
        {selected.content}
      </div>
    </section>
  );
}
