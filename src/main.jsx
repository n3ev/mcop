import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Analytics } from '@vercel/analytics/react'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { captureRef } from './lib/attribution.js'
import './tokens.css'
import './styles.css'
import './homestead.css'

captureRef() // before anything navigates away from the landing URL

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
    <Analytics />
  </React.StrictMode>,
)

// a tab left open across a deploy asks for page files that are gone: get the new ones
window.addEventListener('vite:preloadError', () => {
  const last = Number(sessionStorage.getItem('mcop_reloaded') || 0)
  if (Date.now() - last < 10000) return
  sessionStorage.setItem('mcop_reloaded', String(Date.now()))
  window.location.reload()
})

if (new URLSearchParams(window.location.search).has('fps')) import('./lib/fps.js').then(m => m.fpsMeter())
