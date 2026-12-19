import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

function navLinkClass({ isActive }) {
  return `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
    isActive
      ? 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/30'
      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
  }`;
}

function Navbar() {
  const { user, loginAsDemoRole, loginWithForm, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentRole = user?.role || 'guest';

  const handleRoleSwitch = async (nextRole) => {
    setMobileMenuOpen(false);

    if (nextRole === 'guest') {
      await logout();
      navigate('/');
      return;
    }

    if (import.meta.env.DEV) {
      const creds =
        nextRole === 'admin'
          ? { email: 'admin@campushire.edu', password: 'Admin@123456' }
          : { email: 'student@campushire.edu', password: 'Student@123456' };
      try {
        await loginWithForm(creds);
        navigate(nextRole === 'admin' ? '/admin' : '/student');
        return;
      } catch {
        // Fall back to UI-only demo preview if backend/DB is offline
      }
    }

    loginAsDemoRole(nextRole);
    navigate(nextRole === 'admin' ? '/admin' : '/student');
  };

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  const roleLinks =
    currentRole === 'student'
      ? [
          { to: '/', label: 'Home' },
          { to: '/student', label: 'Student Dashboard' },
          { to: '/resume-scanner', label: 'Resume Scanner' },
          { to: '/mock-interview', label: 'Mock Interview' },
        ]
      : currentRole === 'admin'
        ? [
            { to: '/', label: 'Home' },
            { to: '/admin', label: 'Admin Dashboard' },
            { to: '/resume-scanner', label: 'Resume Scanner' },
            { to: '/mock-interview', label: 'Mock Interview' },
          ]
        : [
            { to: '/', label: 'Home' },
            { to: '/login', label: 'Login' },
            { to: '/register', label: 'Register' },
          ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8"
      >
        {/* Brand */}
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-indigo-500 text-sm font-bold text-slate-950 shadow-sm">
              CH
            </span>
            <span className="text-base font-semibold tracking-tight text-white">
              CampusHire <span className="text-sky-400">AI</span>
            </span>
          </Link>
        </div>

        {/* Desktop Nav Links */}
        <div className="hidden items-center gap-1.5 md:flex">
          {roleLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={navLinkClass}
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        {/* Dev Role Switcher + User Action (Desktop) */}
        <div className="hidden items-center gap-3 md:flex">
          <div
            className="flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-1"
            role="group"
            aria-label="Day 2 developer role switcher"
          >
            <span className="px-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
              Dev Role
            </span>
            {['guest', 'student', 'admin'].map((roleOption) => {
              const active = currentRole === roleOption;
              return (
                <button
                  key={roleOption}
                  type="button"
                  onClick={() => handleRoleSwitch(roleOption)}
                  aria-pressed={active}
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize transition ${
                    active
                      ? 'bg-amber-400 text-slate-950 shadow-xs'
                      : 'text-amber-200/80 hover:bg-amber-500/20 hover:text-amber-100'
                  }`}
                >
                  {roleOption}
                </button>
              );
            })}
          </div>

          {user && (
            <div className="flex items-center gap-2.5 border-l border-slate-800 pl-3">
              <div className="text-right leading-tight">
                <p className="text-xs font-semibold text-slate-100">
                  {user.name}
                </p>
                <p className="text-[11px] capitalize text-sky-400">
                  {user.role}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-slate-600 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                Logout
              </button>
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation-drawer"
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white md:hidden"
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            {mobileMenuOpen ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 6h16M4 12h16M4 18h16"
              />
            )}
          </svg>
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-navigation-drawer"
          className="border-t border-slate-800 bg-slate-950 px-4 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1.5">
            {roleLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                {item.label}
              </NavLink>
            ))}
          </div>

          <div className="mt-4 border-t border-slate-800 pt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Dev Role Switcher (Day 2)
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {['guest', 'student', 'admin'].map((roleOption) => {
                const active = currentRole === roleOption;
                return (
                  <button
                    key={roleOption}
                    type="button"
                    onClick={() => handleRoleSwitch(roleOption)}
                    aria-pressed={active}
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                      active
                        ? 'bg-amber-400 text-slate-950'
                        : 'border border-amber-500/30 bg-amber-500/10 text-amber-200'
                    }`}
                  >
                    {roleOption}
                  </button>
                );
              })}
            </div>

            {user && (
              <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2.5">
                <div>
                  <p className="text-xs font-semibold text-slate-100">
                    {user.name}
                  </p>
                  <p className="text-[11px] capitalize text-sky-400">
                    {user.role} • {user.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
