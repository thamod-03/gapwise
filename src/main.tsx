import '@fontsource-variable/figtree';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';
import { App } from './App';
import { UpdatePrompt } from './components/UpdatePrompt';
import './index.css';

// GitHub Pages only serves index.html at the root, so routes live after the #.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
    <UpdatePrompt />
  </StrictMode>,
);
