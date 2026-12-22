import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Inter is served from this site (no request to Google Fonts).
import '@fontsource-variable/inter/wght.css'
import './index.css'
import App from './App.tsx'
import { startAnalytics } from './lib/analytics'
import { reloadOnLoadError } from './lib/loadErrorReload'

startAnalytics()
reloadOnLoadError()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
