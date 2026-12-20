import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { DataProvider } from './lib/data'
import { WatchProvider } from './lib/watch'

createRoot(document.getElementById('root')!).render(<StrictMode><DataProvider><WatchProvider><App /></WatchProvider></DataProvider></StrictMode>)
