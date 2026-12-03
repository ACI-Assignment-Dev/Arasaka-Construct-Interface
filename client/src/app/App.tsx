import { BrowserRouter } from 'react-router'
import { AuthProvider } from '../features/auth/AuthContext'
import { AppRoutes } from './router'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider><AppRoutes /></AuthProvider>
    </BrowserRouter>
  )
}
