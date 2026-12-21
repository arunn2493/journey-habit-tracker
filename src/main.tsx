import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import PreviewApp from './PreviewApp'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {import.meta.env.DEV && new URLSearchParams(window.location.search).has('preview') ? <PreviewApp /> : <App />}
  </React.StrictMode>,
)
