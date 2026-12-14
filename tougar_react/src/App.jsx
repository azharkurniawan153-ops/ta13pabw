import { Routes } from './router.jsx'
import Navbar from './components/Navbar.jsx'
import ProtectedRoute, { GuestRoute } from './components/ProtectedRoute.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import DestinasiList from './pages/DestinasiList.jsx'
import DestinasiForm from './pages/DestinasiForm.jsx'
import DestinasiDetail from './pages/DestinasiDetail.jsx'
import UlasanPage from './pages/UlasanPage.jsx'
import NotFound from './pages/NotFound.jsx'
import { Navigate } from './router.jsx'

const guard = (page) => <ProtectedRoute>{page}</ProtectedRoute>

// Urutan penting: '/destinasi/baru' harus sebelum '/destinasi/:id'
const routes = [
  { path: '/', element: <Navigate to="/destinasi" /> },
  { path: '/login', element: <GuestRoute><Login /></GuestRoute> },
  { path: '/register', element: <GuestRoute><Register /></GuestRoute> },

  { path: '/destinasi', element: guard(<DestinasiList />) },
  { path: '/destinasi/baru', element: guard(<DestinasiForm />) },
  { path: '/destinasi/:id', element: guard(<DestinasiDetail />) },
  { path: '/destinasi/:id/edit', element: guard(<DestinasiForm />) },
  { path: '/destinasi/:id/ulasan', element: guard(<UlasanPage />) },

  { path: '*', element: <NotFound /> },
]

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes routes={routes} />
      </main>
    </>
  )
}
