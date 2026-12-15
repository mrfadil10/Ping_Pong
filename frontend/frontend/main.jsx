import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import logo from './assets/logo.svg'

// index.html comes from the base image, so set the tab title and icon here.
document.title = 'Ping Pong'
const icon = document.querySelector("link[rel~='icon']") || document.head.appendChild(document.createElement('link'))
icon.rel = 'icon'
icon.type = 'image/svg+xml'
icon.href = logo


ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
