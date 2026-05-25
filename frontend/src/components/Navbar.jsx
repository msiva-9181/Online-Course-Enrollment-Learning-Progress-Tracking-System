import { Bell, LogOut, Menu, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api/axiosClient.js';
import { useAuth } from '../context/AuthContext.jsx';
import { StatusBadge } from './StatusBadge.jsx';

export function Navbar({ onToggleSidebar }) {
  const { user, logout } = useAuth();
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    let ignore = false;

    async function loadNotifications() {
      try {
        const response = await api.get('/notifications');
        if (!ignore) {
          setNotifications(response.data.data);
        }
      } catch {
        if (!ignore) {
          setNotifications([]);
        }
      }
    }

    loadNotifications();
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <header className="topbar">
      <button className="icon-button mobile-only" type="button" onClick={onToggleSidebar} aria-label="Toggle sidebar">
        <Menu size={19} />
      </button>
      <div className="topbar__title">
        <ShieldCheck size={20} />
        <span>Online Course Enrollment & Progress Tracking</span>
      </div>
      <div className="topbar__actions">
        <div className="notification-menu">
          <button className="icon-button" type="button" aria-label="Notifications">
            <Bell size={18} />
            {notifications.some((item) => !item.is_read) ? (
              <span className="notification-dot">{notifications.filter((item) => !item.is_read).length}</span>
            ) : null}
          </button>
          <div className="notification-panel">
            <strong>Notifications</strong>
            {notifications.length ? notifications.slice(0, 5).map((item) => <p key={item.id}>{item.message}</p>) : <p>No notifications yet.</p>}
          </div>
        </div>
        <div className="user-chip">
          <span>{user?.name}</span>
          <StatusBadge tone="neutral">{user?.role}</StatusBadge>
        </div>
        <button className="icon-button" type="button" onClick={logout} aria-label="Logout">
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}

