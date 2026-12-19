import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ErrorBanner from '../components/ui/ErrorBanner';
import GoogleAuthButton from '../components/ui/GoogleAuthButton';

function LoginPage() {
  const { loginWithForm, loginAsDemoRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const oauthError = searchParams.get('oauthError') || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectAfterLogin = (role) => {
    const requestedPath = location.state?.from?.pathname;
    if (requestedPath && requestedPath !== '/login' && requestedPath !== '/register') {
      navigate(requestedPath, { replace: true });
      return;
    }
    navigate(role === 'admin' ? '/admin' : '/student', { replace: true });
  };

  const validate = () => {
    const errors = {};
    if (!email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!validate()) {
      return;
    }

    setSubmitting(true);
    try {
      const loggedIn = await loginWithForm({ email, password });
      redirectAfterLogin(loggedIn.role);
    } catch (error) {
      setFormError(error.normalizedMessage || error.message || 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (role) => {
    setFormError('');
    if (import.meta.env.DEV) {
      const creds =
        role === 'admin'
          ? { email: 'admin@campushire.edu', password: 'Admin@123456' }
          : { email: 'student@campushire.edu', password: 'Student@123456' };
      try {
        setSubmitting(true);
        const loggedIn = await loginWithForm(creds);
        redirectAfterLogin(loggedIn.role);
        return;
      } catch {
        // Fall back to UI-only demo preview if backend/DB is offline
      } finally {
        setSubmitting(false);
      }
    }

    const demoUser = loginAsDemoRole(role);
    if (demoUser) {
      navigate(role === 'admin' ? '/admin' : '/student', { replace: true });
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Sign in to CampusHire AI
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Access your placement dashboard, resume scans, or T&amp;P analytics.
        </p>

        {/* Quick Demo Access */}
        <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
            Day 2 Quick Demo Access
          </p>
          <p className="mt-1 text-xs text-amber-100/80">
            Test student and placement officer RBAC views immediately before Day
            3 auth wiring:
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => handleDemoLogin('student')}
              className="rounded-lg bg-sky-500 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
            >
              Demo Login as Student
            </button>
            <button
              type="button"
              onClick={() => handleDemoLogin('admin')}
              className="rounded-lg border border-indigo-400/50 bg-indigo-500/20 px-3 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/30"
            >
              Demo Login as Admin
            </button>
          </div>
        </div>

        <ErrorBanner
          title="Sign-in failed"
          message={formError || oauthError}
          className="mt-5"
        />

        <div className="mt-5">
          <GoogleAuthButton label="Continue with Google" />
        </div>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-800" />
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
            or with email
          </span>
          <div className="h-px flex-1 bg-slate-800" />
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-sm font-medium text-slate-200"
            >
              Email address <span className="text-rose-400">*</span>
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-required="true"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
              placeholder="student@college.edu"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400"
            />
            {fieldErrors.email && (
              <p id="login-email-error" className="mt-1 text-xs text-rose-400">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-sm font-medium text-slate-200"
            >
              Password <span className="text-rose-400">*</span>
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-required="true"
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? 'login-password-error' : undefined
              }
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400"
            />
            {fieldErrors.password && (
              <p id="login-password-error" className="mt-1 text-xs text-rose-400">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          New to CampusHire AI?{' '}
          <Link
            to="/register"
            className="font-semibold text-sky-400 hover:text-sky-300"
          >
            Create a student account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default LoginPage;
