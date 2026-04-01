import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Layout.css'
import myImage from '../assets/logo.png'; // Logo import


const NAV_MAIN = [
  {
    to: '/', label: 'Dashboard',
    icon: <svg viewBox="0 0 20 20" fill="none"><rect x="2" y="2" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4"/><rect x="11" y="2" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4"/><rect x="2" y="11" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4"/><rect x="11" y="11" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4"/></svg>
  },
  {
    to: '/customers', label: 'Customers',
    icon: <svg viewBox="0 0 20 20" fill="none"><circle cx="8" cy="7" r="3.5" stroke="currentColor" strokeWidth="1.4"/><path d="M2 17c0-3.314 2.686-6 6-6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/><path d="M14.5 12v5M12 14.5h5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>
  },
  {
    to: '/orders', label: 'Orders',
    icon: <svg viewBox="0 0 20 20" fill="none"><rect x="3" y="2" width="14" height="16" rx="2" stroke="currentColor" strokeWidth="1.4"/><path d="M7 7h6M7 10h6M7 13h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>
  },
  {
    to: '/products', label: 'Products',
    icon: <svg viewBox="0 0 20 20" fill="none"><path d="M10 2L18 6.5V13.5L10 18L2 13.5V6.5L10 2Z" stroke="currentColor" strokeWidth="1.4"/><path d="M10 2v16M2 6.5l8 4.5 8-4.5" stroke="currentColor" strokeWidth="1.4"/></svg>
  },
]

const NAV_LOGISTICS = [
  {
    to: '/shipments', label: 'Shipments',
    icon: <svg viewBox="0 0 20 20" fill="none"><path d="M2 13h10V6H2v7z" stroke="currentColor" strokeWidth="1.4"/><path d="M12 9h3l3 3v1h-6V9z" stroke="currentColor" strokeWidth="1.4"/><circle cx="5.5" cy="15.5" r="1.5" stroke="currentColor" strokeWidth="1.3"/><circle cx="14.5" cy="15.5" r="1.5" stroke="currentColor" strokeWidth="1.3"/></svg>
  },
  {
    to: '/payments', label: 'Payments',
    icon: <svg viewBox="0 0 20 20" fill="none"><rect x="2" y="5" width="16" height="11" rx="2" stroke="currentColor" strokeWidth="1.4"/><path d="M2 9h16" stroke="currentColor" strokeWidth="1.4"/><rect x="5" y="12" width="4" height="1.5" rx="0.5" fill="currentColor" opacity="0.5"/></svg>
  },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const handleLogout = () => { logout(); navigate('/login') }

  const hr = new Date().getHours()
  const greeting = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="brand">
            <div className="brand-icon">
              <svg width="100" height="100" viewBox="0 0 100 100" fill="none">
                {/* <path d="M14 2L26 8V20L14 26L2 20V8L14 2Z" stroke="#E8C840" strokeWidth="1.5" fill="none"/>
                <circle cx="14" cy="15" r="3" fill="#E8C840"/> */}
                {/* <img src={myImage} alt="COMPANY-LOGO" /> */}
                <image
                  href={myImage}
                  x="0"
                  y="0"
                  width="100"
                  height="100"
                  preserveAspectRatio="xMidYMid meet"
                />
              </svg>
            </div>
            <div className="brand-text">
              <span className="brand-name">Shyam</span>
              <span className="brand-sub">Exporters</span>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Main</div>
          {NAV_MAIN.map(({ to, label, icon }) => (
            <NavLink key={to} to={to} end={to === '/'}
              className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}>
              <span className="nav-icon">{icon}</span>
              <span>{label}</span>
            </NavLink>
          ))}

          <div className="nav-section-label" style={{marginTop:8}}>Logistics</div>
          {NAV_LOGISTICS.map(({ to, label, icon }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}>
              <span className="nav-icon">{icon}</span>
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar">{user?.avatar}</div>
            <div className="user-info">
              <span className="user-name">{user?.name}</span>
              <span className="user-role">{user?.role === 'admin' ? 'Administrator' : 'Staff'}</span>
            </div>
            <button className="logout-btn" onClick={handleLogout} title="Sign out">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M6 2H3a1 1 0 00-1 1v10a1 1 0 001 1h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                <path d="M11 5l3 3-3 3M14 8H6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <span className="page-greeting">{greeting},</span>
            <h1 className="page-title">
              {user?.name?.split(' ')[0]} <em>{user?.name?.split(' ').slice(1).join(' ')}</em> 
            </h1>
          </div>
          <div className="topbar-right">
            <div className="role-badge">
              <span className="badge-dot"></span>
              <span>{user?.role === 'admin' ? 'Admin' : 'Staff'}</span>
            </div>
            <div className="topbar-date">
              {new Date().toLocaleDateString('en-IN', {weekday:'short', day:'numeric', month:'long', year:'numeric'})}
            </div>
          </div>
        </header>

        <div className="page-body scrollable">
          <Outlet />
        </div>
      </main>
    </div>
  )
}