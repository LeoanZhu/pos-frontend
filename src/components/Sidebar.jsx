import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

export default function Sidebar() {
  const restaurant = useAuthStore((state) => state.restaurant);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

    const navItems = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/register', label: 'Orders' },
    { to: '/menu', label: 'Menu' },
    { to: '/website', label: 'Website' },
    { to: '/reports', label: 'Reports' },
    { to: '/settings', label: 'Settings' },
    ];

  return (
    <div className="sidebar">
      <div className="sidebar-brand">{restaurant?.name || 'POS'}</div>

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">{restaurant?.name}</div>
        <button onClick={() => { logout(); navigate('/'); }}>Sign Out</button>
      </div>
    </div>
  );
}