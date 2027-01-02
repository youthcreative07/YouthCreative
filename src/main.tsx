import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import {ensureSupabaseClient, isSupabaseConfigured} from './lib/supabase.ts';
import './index.css';

if (!isSupabaseConfigured) {
  void ensureSupabaseClient();
}

window.addEventListener('vite:preloadError', (event) => {
  const storageKey = 'yc_preload_autoreload_ts';
  try {
    const lastAttempt = Number(window.sessionStorage.getItem(storageKey) || '0');
    if (!lastAttempt || Date.now() - lastAttempt > 15000) {
      event.preventDefault();
      window.sessionStorage.setItem(storageKey, String(Date.now()));
      const url = new URL(window.location.href);
      url.searchParams.set('_r', String(Date.now()));
      window.location.replace(url.toString());
    }
  } catch {
    // Allow default error handling to bubble to ErrorBoundary
  }
});

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
