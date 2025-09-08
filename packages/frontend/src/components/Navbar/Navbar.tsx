import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useCredits } from '../../contexts/CreditsContext';
import './Navbar.css';

const Navbar: React.FC = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const { totalCredits } = useCredits();
  const location = useLocation();

  if (!isAuthenticated) {
    return null;
  }

  const navItems = [
    { path: '/', label: 'Dashboard', icon: '🏠' },
    { path: '/activities', label: 'Activities', icon: '⚡' },
    { path: '/spending', label: 'Spending', icon: '🛍️' },
    { path: '/leaderboard', label: 'Leaderboard', icon: '🏆' },
    { path: '/profile', label: 'Profile', icon: '👤' },
  ];

  return (
    <nav className="minecraft-navbar">
      <div className="navbar-container">
        <div className="navbar-brand">
          <Link to="/" className="brand-link">
            <span className="brand-icon">⛏️</span>
            <span className="brand-text">Practice Credits</span>
          </Link>
        </div>

        <div className="navbar-nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-text">{item.label}</span>
            </Link>
          ))}
        </div>

        <div className="navbar-user">
          <div className="credits-display-nav">
            <span className="credits-icon">💎</span>
            <span className="credits-amount">{totalCredits}</span>
          </div>

          <div className="user-menu">
            <span className="user-name">{user?.name}</span>
            {user?.role === 'admin' && <span className="admin-badge">ADMIN</span>}
            <button onClick={logout} className="logout-btn">
              🚪 Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
