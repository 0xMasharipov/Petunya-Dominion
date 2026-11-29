import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/manrope';
import '@fontsource/cinzel/500.css';
import '@fontsource/cinzel/600.css';
import './styles.css';
const App = React.lazy(() => new URLSearchParams(location.search).has('legacy') ? import('./App') : import('./campaign/App'));
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><React.Suspense fallback={<div className="world-loading">Petunya Dominion…</div>}><App /></React.Suspense></React.StrictMode>);
