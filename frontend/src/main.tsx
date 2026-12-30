import {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import './index.css'
import App from "@/App.tsx";
import {initInstallPrompt} from "@/components/pwa/installPrompt.ts";
import {initAppUpdate} from "@/features/update/appUpdate.ts";

initInstallPrompt()
initAppUpdate()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
