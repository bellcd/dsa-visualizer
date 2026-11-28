import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { demoSwapDef } from '../algorithms/fixtures/demo-swap.js';
import { menuGroups } from '../algorithms/index.js';
import { trace } from '../trace/index.js';
import { App } from './app.js';
import './theme.css';

const root = document.getElementById('root');
if (root === null) throw new Error('Missing #root element');

createRoot(root).render(
  <StrictMode>
    <App
      search={location.search}
      menuGroups={menuGroups}
      trace={trace(demoSwapDef, { values: [5, 2, 8, -3, 9] })}
    />
  </StrictMode>,
);
