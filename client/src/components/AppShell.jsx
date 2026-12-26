import { Brand, ThemeToggle } from './Brand';
import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { CalendarDays, BookOpenCheck, Bot, LayoutDashboard, LibraryBig, LogOut, UserRound, FileText } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from './ui/button';
import { cn } from '../lib/utils';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/study', label: 'Study Plans', icon: CalendarDays },
  { to: '/dsa', label: 'DSA Tracker', icon: BookOpenCheck },
  { to: '/questions', label: 'Question Bank', icon: LibraryBig },
  { to: '/interview', label: 'Mock Interview', icon: Bot },
  { to: '/resume', label: 'Resume Analyzer', icon: FileText },
  { to: '/profile', label: 'Profile', icon: UserRound },
];

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="workspace min-h-screen text-slate-950">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-1 px-3 py-3 sm:px-4">
          <Brand />
          <div className="flex items-center gap-2">
            <div className="hidden max-w-64 truncate text-right sm:block">
              <p className="truncate text-sm font-medium text-slate-900">{user?.name || 'Student'}</p>
              <p className="truncate text-xs text-slate-500">{user?.demo ? 'Demo account' : user?.email}</p>
            </div>
            <ThemeToggle />
            <Button type="button" variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              {user?.demo ? 'Exit demo' : 'Logout'}
            </Button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-3">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950',
                  isActive && 'bg-indigo-50 text-indigo-800 hover:bg-indigo-50 hover:text-indigo-800'
                )
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        {user?.demo && (
          <div className="mb-4 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-950">
            <strong>One-hour demo</strong> · You are exploring a private copy of sample data. Changes expire with this session. Use fictional information.
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
