import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app';
import { firebaseConfig } from './lib/cloud/config';
import { startSession } from './lib/cloud/session';
import { readLocal } from './lib/storage';
import { connectLocal } from './store/planner';
import './styles/index.css';

// after an update the old page may ask for files that no longer exist; one reload fetches the new ones
addEventListener('vite:preloadError', (e) => {
  if (sessionStorage.getItem('cc-reloaded')) return;
  sessionStorage.setItem('cc-reloaded', '1');
  e.preventDefault();
  location.reload();
});

if (firebaseConfig.apiKey) void startSession();
else connectLocal(readLocal('cc-items', []));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
