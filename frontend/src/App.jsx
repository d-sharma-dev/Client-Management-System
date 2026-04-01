import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Login     from './pages/Login'
import Dashboard from './pages/Dashboard'
import Customers from './pages/Customers'
import Products  from './pages/Products'
import Orders    from './pages/Orders'
import Shipments from './pages/Shipments'
import Payments  from './pages/Payments'
import Invoice   from './pages/Invoice'
import Layout    from './components/Layout'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return null
  return user ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index             element={<Dashboard />} />
        <Route path="customers"  element={<Customers />} />
        <Route path="products"   element={<Products />} />
        <Route path="orders"     element={<Orders />} />
        <Route path="shipments"  element={<Shipments />} />
        <Route path="payments"   element={<Payments />} />
      </Route>

      {/* Invoice gets full page, no sidebar */}
      <Route path="/invoice/:id" element={
        <ProtectedRoute><Invoice /></ProtectedRoute>
      } />
    </Routes>
  )
}