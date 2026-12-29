import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import '@/app.css'
import { App } from '@/App'

createRoot(document.getElementById('app')!).render(<StrictMode><MotionConfig reducedMotion="user"><App /></MotionConfig></StrictMode>)
if (import.meta.env.PROD) navigator.serviceWorker?.register('/sw.js').catch(() => {})
