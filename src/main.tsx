import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { startAppUpdates } from './lib/appUpdate.ts';
import { startOfflinePictures } from './lib/offlinePictures.ts';
import './index.css';

startAppUpdates();
startOfflinePictures();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
