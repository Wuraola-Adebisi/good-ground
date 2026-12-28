import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import './workspace.css';
import './site.css';
import './life.css';

// The build emits meaningful, crawlable HTML before the app bundle runs.
// Remove that fallback only when JavaScript is available to render the app.
document.getElementById('seo-fallback')?.remove();

createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App /></React.StrictMode>,
);
