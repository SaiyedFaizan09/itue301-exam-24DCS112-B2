import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CalendarPlus, ClipboardList, LogOut, ShieldCheck, Stethoscope } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const getHomeRouteForRole = (role) => {
  if (role === 'admin') return '/admin';
  if (role === 'doctor') return '/doctor';
  return '/book';
};

const NavBar = () => {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navLinkClass = (path) =>
    `inline-flex items-center gap-1.5 border px-3 py-1.5 text-sm font-semibold focus:outline-2 focus:outline-offset-2 focus:outline-blue-700 ${
      location.pathname === path
        ? 'border-slate-950 bg-slate-950 text-white'
        : 'border-slate-400 bg-white text-slate-950 hover:bg-slate-100'
    }`;

  return (
    <header className="border-b-2 border-slate-950 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <Link
            to={token ? getHomeRouteForRole(role) : '/'}
            className="text-lg font-bold tracking-tight text-slate-950 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
          >
            MEDISLOT CLINIC
          </Link>
          {user && (
            <span className="border border-slate-800 bg-stone-100 px-2 py-0.5 text-xs font-bold uppercase text-slate-900">
              {user.name} ({role})
            </span>
          )}
        </div>

        {token && (
          <nav className="flex flex-wrap items-center gap-2" aria-label="Primary Navigation">
            {role === 'admin' ? (
              <Link to="/admin" className={navLinkClass('/admin')}>
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Admin Panel
              </Link>
            ) : role === 'doctor' ? (
              <Link to="/doctor" className={navLinkClass('/doctor')}>
                <Stethoscope className="h-4 w-4" aria-hidden="true" />
                Doctor Panel
              </Link>
            ) : (
              <>
                <Link to="/book" className={navLinkClass('/book')}>
                  <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                  Book Appointment
                </Link>
                <Link to="/my-appointments" className={navLinkClass('/my-appointments')}>
                  <ClipboardList className="h-4 w-4" aria-hidden="true" />
                  My Appointments
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex cursor-pointer items-center gap-1.5 border border-red-800 bg-red-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-800 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Logout
            </button>
          </nav>
        )}
      </div>
    </header>
  );
};

export default NavBar;
