import React from 'react';
import { Home, Library, PlusSquare, Clock, LogOut } from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';

export default function Sidebar({ activeView, setActiveView, onHomeClick, user, onLoginSuccess, onLogout }) {
  return (
    <div className="sidebar" style={{ display: 'flex', flexDirection: 'column' }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '1.5rem', paddingLeft: '4px' }}>
          <img src="/Logo.png" alt="Melodix Logo" style={{ width: '40px', height: '40px', objectFit: 'contain' }} />
          <h1 style={{ margin: 0, padding: 0 }}>Melodix</h1>
        </div>
        <nav className="sidebar-nav">
          <div 
            className={`nav-item ${activeView === 'home' ? 'active' : ''}`}
            onClick={() => {
              setActiveView('home');
              if (onHomeClick) onHomeClick();
            }}
          >
            <Home size={24} />
            <span>Home</span>
          </div>
          <div 
            className={`nav-item ${activeView === 'playlists' ? 'active' : ''}`}
            onClick={() => setActiveView('playlists')}
          >
            <Library size={24} />
            <span>Your Library</span>
          </div>
          <div 
            className={`nav-item ${activeView === 'history' ? 'active' : ''}`}
            onClick={() => setActiveView('history')}
          >
            <Clock size={24} />
            <span>Recently Played</span>
          </div>
        </nav>
      </div>

      <div className="sidebar-footer" style={{ marginTop: 'auto', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <img src={user.picture} alt="Profile" style={{ width: '32px', height: '32px', borderRadius: '50%' }} />
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ color: 'var(--text-primary)', fontSize: '0.9rem', fontWeight: 'bold' }}>{user.name}</span>
              </div>
            </div>
            <button onClick={onLogout} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }} title="Logout">
              <LogOut size={20} />
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <GoogleLogin
              onSuccess={onLoginSuccess}
              onError={() => console.error('Login Failed')}
              theme="filled_black"
              shape="pill"
            />
          </div>
        )}
      </div>
    </div>
  );
}
