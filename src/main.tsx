import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { polyfillCountryFlagEmojis } from 'country-flag-emoji-polyfill';
import '@fontsource-variable/inter';
import './styles.css';
import App from './App';

// Windows no dibuja las banderas emoji: este polyfill carga una fuente solo para ellas.
polyfillCountryFlagEmojis();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
