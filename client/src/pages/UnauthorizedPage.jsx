import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function UnauthorizedPage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center sm:px-6">
      <span className="inline-flex rounded-full border border-rose-500/40 bg-rose-500/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-rose-300">
        HTTP 403 • Forbidden
      </span>

      <h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
        Access restricted for your role
      </h1>

      <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
        {user
          ? `You are currently signed in as ${user.name} (${user.role}), which does not have permission to view this page.`
          : 'You do not have permission to access this page.'}
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
        >
          Back to Home
        </Link>
        {user?.role === 'student' && (
          <Link
            to="/student"
            className="rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-slate-800"
          >
            Go to Student Dashboard
          </Link>
        )}
        {user?.role === 'admin' && (
          <Link
            to="/admin"
            className="rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-slate-800"
          >
            Go to Admin Dashboard
          </Link>
        )}
      </div>
    </div>
  );
}

export default UnauthorizedPage;
