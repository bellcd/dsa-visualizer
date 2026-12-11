import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { menuGroups } from '../algorithms/index.js';
import { App } from './app.js';
import './theme.css';

const MAX_SEED = 2 ** 32;

const root = document.getElementById('root');
if (root === null) throw new Error('Missing #root element');

createRoot(root).render(
  <StrictMode>
    <App
      search={location.search}
      menuGroups={menuGroups}
      onSearchChange={(search) => {
        history.replaceState(undefined, '', `${location.pathname}${search}`);
      }}
      newSeed={() => Math.floor(Math.random() * MAX_SEED)}
    />
  </StrictMode>,
);
