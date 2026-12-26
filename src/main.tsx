import '@fontsource/biz-udpgothic/400.css'
import '@fontsource/biz-udpgothic/700.css'
import './index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { AppLayout } from '@/components/AppLayout'
import { GardenPage } from '@/pages/GardenPage'
import { GameEditorPage } from '@/pages/GameEditorPage'
import { GamesPage } from '@/pages/GamesPage'
import { HomePage } from '@/pages/HomePage'
import { LoginPage } from '@/pages/LoginPage'
import { PlayPage } from '@/pages/PlayPage'
import { PosesPage } from '@/pages/PosesPage'
import { PreparePage } from '@/pages/PreparePage'
import { ResultPage } from '@/pages/ResultPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { SessionLayout } from '@/session/SessionLayout'
import { SettingsProvider } from '@/session/settings'

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/poses', element: <PosesPage /> },
      { path: '/games', element: <GamesPage /> },
      { path: '/games/new', element: <GameEditorPage key="new" /> },
      { path: '/games/:id', element: <GameEditorPage key="edit" /> },
      { path: '/garden', element: <GardenPage /> },
      { path: '/settings', element: <SettingsPage /> },
      { path: '/login', element: <LoginPage /> },
    ],
  },
  {
    element: <SessionLayout />,
    children: [
      { path: '/prepare', element: <PreparePage /> },
      { path: '/play', element: <PlayPage /> },
      { path: '/result', element: <ResultPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
], { basename: import.meta.env.BASE_URL })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
      <RouterProvider router={router} />
    </SettingsProvider>
  </StrictMode>,
)
