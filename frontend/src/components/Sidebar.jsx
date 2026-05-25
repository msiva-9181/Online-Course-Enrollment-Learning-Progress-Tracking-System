import {
  Award,
  BarChart3,
  BookOpen,
  ClipboardList,
  FilePlus2,
  GraduationCap,
  Home,
  LineChart,
  ListChecks,
  Upload
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const items = [
  { to: '/dashboard', label: 'Dashboard', icon: Home, roles: ['student', 'instructor', 'coordinator', 'admin'] },
  { to: '/courses', label: 'Courses', icon: BookOpen, roles: ['student', 'instructor', 'coordinator', 'admin'] },
  { to: '/instructor/courses', label: 'Manage Courses', icon: FilePlus2, roles: ['instructor', 'coordinator', 'admin'] },
  { to: '/lessons', label: 'Lessons', icon: ListChecks, roles: ['instructor', 'coordinator', 'admin'] },
  { to: '/assignments', label: 'Assignments', icon: Upload, roles: ['student'] },
  { to: '/progress', label: 'Progress', icon: ClipboardList, roles: ['student', 'instructor', 'coordinator', 'admin'] },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, roles: ['instructor', 'coordinator', 'admin'] },
  { to: '/certificates', label: 'Certificates', icon: Award, roles: ['student'] }
];

export function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const visible = items.filter((item) => item.roles.includes(user?.role));

  return (
    <>
      <aside className={open ? 'sidebar is-open' : 'sidebar'}>
        <div className="sidebar__brand">
          <GraduationCap size={26} />
          <div>
            <strong>LearnTrack</strong>
            <span>JWT Learning Portal</span>
          </div>
        </div>
        <nav>
          {visible.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} onClick={onClose} className={({ isActive }) => (isActive ? 'sidebar-link is-active' : 'sidebar-link')}>
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="sidebar__footer">
          <LineChart size={17} />
          <span>SQLite-backed analytics</span>
        </div>
      </aside>
      {open ? <button className="sidebar-scrim" type="button" aria-label="Close sidebar" onClick={onClose} /> : null}
    </>
  );
}
