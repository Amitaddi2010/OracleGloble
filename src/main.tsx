import '@fontsource/inter/300.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/raleway/400.css';
import '@fontsource/im-fell-english/latin-400.css';

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { CrashScreen } from './components/CrashScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';
import './sky.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary fallback={<CrashScreen />}>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Non-blocking optional offline support
    });
  });
}
