import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    title: 'Resume-to-JD Heuristic Analyzer',
    description:
      'Upload your PDF resume against any campus job description to surface matched skills, missing competencies, and actionable improvement feedback.',
    badge: 'Student Tool',
  },
  {
    title: 'Role-Based AI Mock Interviews',
    description:
      'Practice structured 5-turn technical interviews tailored to each role stack with per-turn scoring and architecture-focused critique.',
    badge: '5-Turn Practice',
  },
  {
    title: 'T&P Batch Readiness Analytics',
    description:
      'Placement officers can publish active job roles, track cohort scan averages, and pinpoint top skill gaps across the entire graduating batch.',
    badge: 'Admin Insights',
  },
];

function LandingPage() {
  const { user, loginAsDemoRole } = useAuth();
  const [health, setHealth] = useState({
    status: 'checking',
    timestamp: null,
    error: null,
  });

  const fetchHealth = useCallback(async () => {
    try {
      const { data } = await api.get('/health');
      return {
        status: data?.status === 'ok' ? 'online' : 'degraded',
        timestamp: data?.timestamp || new Date().toISOString(),
        error: null,
      };
    } catch (error) {
      return {
        status: 'offline',
        timestamp: null,
        error: error.normalizedMessage || 'Backend unreachable',
      };
    }
  }, []);

  const checkHealth = useCallback(async () => {
    setHealth((prev) => ({ ...prev, status: 'checking', error: null }));
    const nextHealth = await fetchHealth();
    setHealth(nextHealth);
  }, [fetchHealth]);

  useEffect(() => {
    let active = true;
    fetchHealth().then((nextHealth) => {
      if (active) {
        setHealth(nextHealth);
      }
    });
    return () => {
      active = false;
    };
  }, [fetchHealth]);

  const primaryCta =
    user?.role === 'admin'
      ? { to: '/admin', label: 'Open Admin Dashboard' }
      : user?.role === 'student'
        ? { to: '/student', label: 'Open Student Dashboard' }
        : { to: '/login', label: 'Sign In to Portal' };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-b from-slate-900/90 to-slate-950 p-8 sm:p-12 lg:p-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl"
        />
        <div className="relative max-w-3xl">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-sky-300">
              CampusHire AI • Placement Readiness
            </span>

            {/* Live /api/health Status Badge */}
            <div
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${
                health.status === 'online'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : health.status === 'checking'
                    ? 'border-slate-700 bg-slate-800/80 text-slate-300'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  health.status === 'online'
                    ? 'bg-emerald-400'
                    : health.status === 'checking'
                      ? 'animate-pulse bg-sky-400'
                      : 'bg-amber-400'
                }`}
              />
              <span>
                {health.status === 'online' && 'API Health: Online (/api/health)'}
                {health.status === 'checking' && 'Checking /api/health...'}
                {health.status === 'degraded' && 'API Health: Degraded'}
                {health.status === 'offline' &&
                  'API Offline (Using Day 2 Mock Data)'}
              </span>
              <button
                type="button"
                onClick={checkHealth}
                className="ml-1 rounded px-1.5 py-0.5 text-[11px] font-semibold underline decoration-dotted underline-offset-2 hover:text-white"
              >
                Refresh
              </button>
            </div>
          </div>

          <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Prepare smarter for campus placements with{' '}
            <span className="bg-gradient-to-r from-sky-400 to-indigo-400 bg-clip-text text-transparent">
              AI skill-gap & mock interview coaching
            </span>
            .
          </h1>

          <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">
            Built for MCA &amp; B.Tech students and Training &amp; Placement
            cells. Match your PDF resume against live Job Descriptions, uncover
            missing competencies, and rehearse role-specific technical
            interviews.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to={primaryCta.to}
              className="inline-flex items-center justify-center rounded-xl bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-sm transition hover:bg-sky-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
            >
              {primaryCta.label}
            </Link>

            {!user && (
              <>
                <Link
                  to="/student"
                  onClick={() => loginAsDemoRole('student')}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:border-slate-600 hover:bg-slate-800"
                >
                  Try Student Demo
                </Link>
                <Link
                  to="/admin"
                  onClick={() => loginAsDemoRole('admin')}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:border-slate-600 hover:bg-slate-800"
                >
                  Try Admin Demo
                </Link>
              </>
            )}
          </div>

          {health.timestamp && (
            <p className="mt-4 text-xs text-slate-400">
              Last verified backend heartbeat:{' '}
              <time dateTime={health.timestamp}>
                {new Date(health.timestamp).toLocaleString()}
              </time>
            </p>
          )}
        </div>
      </section>

      {/* Feature Highlights */}
      <section aria-labelledby="features-heading" className="mt-12">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2
              id="features-heading"
              className="text-2xl font-semibold tracking-tight text-white"
            >
              End-to-End Placement Readiness Architecture
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Role-tailored workflows for students and T&amp;P administrators.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-6 transition hover:border-slate-700"
            >
              <div>
                <span className="inline-flex rounded-full border border-indigo-400/30 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-semibold text-indigo-300">
                  {feature.badge}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-white">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {feature.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export default LandingPage;
