import { useEffect } from 'react'
import AppRouter from './routes/AppRouter'
import WindowControls from './components/WindowControls'
import {
  applyAppearanceToDocument,
  loadAppearanceSettings
} from './services/clientSettingsStorage'

export default function App(): React.JSX.Element {
  useEffect(() => {
    applyAppearanceToDocument(loadAppearanceSettings())
  }, [])

  return (
    <>
      <div className="window-drag-region" />
      <WindowControls />
      <AppRouter />
    </>
  )
}


