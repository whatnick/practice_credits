import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';
import './Login.css';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, isAuthenticated, loading } = useAuth();

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login(email, password);
      toast.success('Welcome to Practice Credits!');
    } catch (error) {
      toast.error('Invalid credentials. Try admin@test.com/admin or kid@test.com/kid');
    }
  };

  const handleDemoLogin = (type: 'admin' | 'kid') => {
    if (type === 'admin') {
      setEmail('admin@test.com');
      setPassword('admin');
    } else {
      setEmail('kid@test.com');
      setPassword('kid');
    }
  };

  return (
    <div className="login-container">
      <div className="login-background">
        <div className="minecraft-blocks">
          {Array.from({ length: 20 }).map((_, i) => (
            <div key={i} className={`block block-${(i % 4) + 1}`} />
          ))}
        </div>
      </div>
      
      <div className="login-card">
        <div className="login-header">
          <div className="login-icon">⛏️</div>
          <h1 className="login-title">Practice Credits</h1>
          <p className="login-subtitle">Minecraft-Style Practice Tracker</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="email" className="form-label">Email Address</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="minecraft-input"
              placeholder="Enter your email"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password" className="form-label">Password</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="minecraft-input"
              placeholder="Enter your password"
              required
            />
          </div>

          <button 
            type="submit" 
            className="minecraft-btn primary login-btn"
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Enter World'}
          </button>
        </form>

        <div className="demo-accounts">
          <p className="demo-title">Demo Accounts:</p>
          <div className="demo-buttons">
            <button 
              type="button"
              onClick={() => handleDemoLogin('admin')}
              className="minecraft-btn secondary demo-btn"
            >
              👨‍💼 Parent (Admin)
            </button>
            <button 
              type="button"
              onClick={() => handleDemoLogin('kid')}
              className="minecraft-btn secondary demo-btn"
            >
              👶 Kid (User)
            </button>
          </div>
        </div>

        <div className="login-footer">
          <p>Track your practice activities and earn credits!</p>
          <div className="feature-list">
            <div className="feature-item">⚡ Track Activities</div>
            <div className="feature-item">💎 Earn Credits</div>
            <div className="feature-item">🏆 View Progress</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
