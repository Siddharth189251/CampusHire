import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DEMO_USERS } from '../services/mockData';
import { createJob, getJobs, toggleJobStatus } from '../services/jobService';
import { getBatchAnalytics } from '../services/scanService';
import Loader from '../components/ui/Loader';
import ErrorBanner from '../components/ui/ErrorBanner';
import EmptyState from '../components/ui/EmptyState';

function AdminDashboard() {
  const { user } = useAuth();

  const [analytics, setAnalytics] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Job creation modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [requiredSkills, setRequiredSkills] = useState('');
  const [description, setDescription] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [analyticsData, jobsData] = await Promise.all([
        getBatchAnalytics(),
        getJobs({ page: 1, limit: 25, includeInactive: true, sortBy: 'newest' }),
      ]);
      setAnalytics(analyticsData);
      setJobs(jobsData.items);
    } catch (error) {
      setLoadError(
        error.normalizedMessage ||
          error.message ||
          'Unable to load placement analytics and job roles.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      getBatchAnalytics(),
      getJobs({ page: 1, limit: 25, includeInactive: true, sortBy: 'newest' }),
    ])
      .then(([analyticsData, jobsData]) => {
        if (!active) return;
        setAnalytics(analyticsData);
        setJobs(jobsData.items);
        setLoadError('');
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(
          error.normalizedMessage ||
            error.message ||
            'Unable to load placement analytics and job roles.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!modalOpen) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setModalOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen]);

  const validateModal = () => {
    const errors = {};
    if (!title.trim()) errors.title = 'Job title is required.';
    if (!company.trim()) errors.company = 'Company name is required.';
    if (!requiredSkills.trim()) {
      errors.requiredSkills = 'Enter at least one skill separated by commas.';
    }
    if (!description.trim() || description.trim().length < 10) {
      errors.description = 'Provide a description of at least 10 characters.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateJob = async (event) => {
    event.preventDefault();
    setSubmitError('');
    if (!validateModal()) {
      return;
    }

    setSubmitting(true);
    try {
      await createJob({
        title,
        company,
        requiredSkills,
        description,
        createdBy: user?.id || 'admin',
      });
      setTitle('');
      setCompany('');
      setRequiredSkills('');
      setDescription('');
      setFormErrors({});
      setModalOpen(false);
      await loadDashboardData();
    } catch (error) {
      const baseMsg =
        error.normalizedMessage ||
        error.message ||
        'Failed to publish job role.';
      if (error.response?.status === 403 || error.response?.status === 401) {
        setSubmitError(
          `${baseMsg} Sign in with a real Admin account (e.g., admin@campushire.edu on /login) to publish job roles.`
        );
      } else {
        setSubmitError(baseMsg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (jobId, nextIsActive) => {
    try {
      await toggleJobStatus(jobId, nextIsActive);
      await loadDashboardData();
    } catch (error) {
      setLoadError(
        error.normalizedMessage || error.message || 'Failed to update job status.'
      );
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Dev Role Preview Notice */}
      {user?.id === DEMO_USERS.admin.id && (
        <div
          role="note"
          className="flex flex-col justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 sm:flex-row sm:items-center"
        >
          <span>
            You are previewing the Admin UI via the Dev Role switcher. Publishing
            or modifying Job Roles requires a real Admin session cookie
            (seeded account: <strong>admin@campushire.edu</strong>).
          </span>
          <Link
            to="/login"
            className="shrink-0 rounded-lg border border-amber-400/40 bg-amber-400/20 px-3 py-1.5 font-semibold text-amber-100 hover:bg-amber-400/30"
          >
            Sign in as Admin
          </Link>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
            Training &amp; Placement Cell
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Admin Placement Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Monitor batch-wide readiness, identify common skill gaps, and manage
            campus job descriptions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setSubmitError('');
            setFormErrors({});
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
        >
          + Create Job Role
        </button>
      </div>

      {loading ? (
        <Loader
          variant="skeleton"
          rows={4}
          label="Loading batch placement analytics..."
        />
      ) : loadError ? (
        <ErrorBanner
          title="Could not load admin analytics"
          message={loadError}
          onRetry={loadDashboardData}
        />
      ) : (
        <>
          {/* Batch Readiness Summary Cards */}
          <section
            aria-label="Batch readiness summary"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Total Students
              </p>
              <p className="mt-2 text-3xl font-bold text-white">
                {analytics.totalStudents}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Active graduating batch cohort
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Total Resume Scans
              </p>
              <p className="mt-2 text-3xl font-bold text-sky-400">
                {analytics.totalScans}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Across {analytics.mockInterviewsCompleted} mock interviews
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Batch Average Score
              </p>
              <p className="mt-2 text-3xl font-bold text-emerald-400">
                {analytics.averageHeuristicScore}%
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Mean heuristic JD alignment
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Active Job Roles
              </p>
              <p className="mt-2 text-3xl font-bold text-indigo-400">
                {analytics.activeJobRoles}{' '}
                <span className="text-base font-medium text-slate-400">
                  / {analytics.totalJobRoles}
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Visible to students for scanning
              </p>
            </div>
          </section>

          {/* Skill-Gap Breakdown & Readiness Bands */}
          <div className="grid gap-8 lg:grid-cols-12">
            <section
              aria-labelledby="skill-gap-heading"
              className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 lg:col-span-7"
            >
              <h2
                id="skill-gap-heading"
                className="text-lg font-semibold text-white"
              >
                Top Missing Skills Across Batch
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Percentage of student resume scans missing each high-demand
                competency.
              </p>

              <div className="mt-6 space-y-4">
                {analytics.topMissingSkills.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-800 bg-slate-950/50 p-4 text-xs text-slate-400">
                    No missing-skill data yet. Metrics populate automatically
                    after students upload resumes in the Resume Scanner.
                  </p>
                ) : (
                  analytics.topMissingSkills.map((item) => (
                    <div key={item.skill}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-200">
                          {item.skill}
                        </span>
                        <span className="text-xs font-semibold text-rose-300">
                          {item.percentage}% missing ({item.missingCount} scan
                          {item.missingCount === 1 ? '' : 's'})
                        </span>
                      </div>
                      <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500"
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section
              aria-labelledby="readiness-bands-heading"
              className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 lg:col-span-5"
            >
              <h2
                id="readiness-bands-heading"
                className="text-lg font-semibold text-white"
              >
                Cohort Readiness Distribution
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Resume scans grouped by heuristic score band.
              </p>

              <div className="mt-6 space-y-4">
                {(() => {
                  const totalBandScans = analytics.readinessBands.reduce(
                    (sum, b) => sum + b.count,
                    0
                  );
                  return analytics.readinessBands.map((band) => {
                    const share =
                      totalBandScans > 0
                        ? Math.round((band.count / totalBandScans) * 100)
                        : 0;
                    return (
                      <div
                        key={band.label}
                        className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-200">
                            {band.label}
                          </span>
                          <span className="text-slate-400">
                            {band.count} scan{band.count === 1 ? '' : 's'} ({share}%)
                          </span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full ${band.color}`}
                            style={{ width: `${share}%` }}
                          />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </section>
          </div>

          {/* Job Roles Management Table */}
          <section
            aria-labelledby="manage-jobs-heading"
            className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6"
          >
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2
                  id="manage-jobs-heading"
                  className="text-lg font-semibold text-white"
                >
                  Published Job Roles
                </h2>
                <p className="text-xs text-slate-400">
                  Activate or pause roles visible in student resume scanning and
                  mock interviews.
                </p>
              </div>
            </div>

            {jobs.length === 0 ? (
              <EmptyState
                className="mt-4"
                title="No job roles published yet"
                subtitle="Create your first campus placement role so students can begin scanning resumes."
                actionLabel="+ Create Job Role"
                onAction={() => setModalOpen(true)}
              />
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                      <th className="pb-3 pr-4 font-semibold">Role</th>
                      <th className="pb-3 pr-4 font-semibold">Company</th>
                      <th className="pb-3 pr-4 font-semibold">Skills</th>
                      <th className="pb-3 pr-4 font-semibold">Status</th>
                      <th className="pb-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {jobs.map((job) => (
                      <tr key={job._id}>
                        <td className="py-3.5 pr-4 font-semibold text-white">
                          {job.title}
                        </td>
                        <td className="py-3.5 pr-4 text-slate-300">
                          {job.company}
                        </td>
                        <td className="py-3.5 pr-4">
                          <div className="flex flex-wrap gap-1">
                            {job.requiredSkills.slice(0, 4).map((skill) => (
                              <span
                                key={skill}
                                className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-[11px] text-slate-300"
                              >
                                {skill}
                              </span>
                            ))}
                            {job.requiredSkills.length > 4 && (
                              <span className="text-[11px] text-slate-400">
                                +{job.requiredSkills.length - 4}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 pr-4">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                              job.isActive
                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                : 'border-slate-700 bg-slate-800 text-slate-400'
                            }`}
                          >
                            {job.isActive ? 'Active' : 'Paused'}
                          </span>
                        </td>
                        <td className="py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(job._id, !job.isActive)}
                            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
                          >
                            {job.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* Job Role Creation Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-job-modal-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <h2
                id="create-job-modal-title"
                className="text-lg font-semibold text-white"
              >
                Publish New Job Role
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                ✕
              </button>
            </div>

            <ErrorBanner
              title="Could not create job role"
              message={submitError}
              className="mt-4"
            />

            <form onSubmit={handleCreateJob} noValidate className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="job-title"
                  className="block text-sm font-medium text-slate-200"
                >
                  Role Title <span className="text-rose-400">*</span>
                </label>
                <input
                  id="job-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  aria-required="true"
                  aria-invalid={Boolean(formErrors.title)}
                  placeholder="e.g., Associate Backend Engineer"
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400"
                />
                {formErrors.title && (
                  <p className="mt-1 text-xs text-rose-400">{formErrors.title}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="job-company"
                  className="block text-sm font-medium text-slate-200"
                >
                  Company Name <span className="text-rose-400">*</span>
                </label>
                <input
                  id="job-company"
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  aria-required="true"
                  aria-invalid={Boolean(formErrors.company)}
                  placeholder="e.g., CloudPulse India"
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400"
                />
                {formErrors.company && (
                  <p className="mt-1 text-xs text-rose-400">
                    {formErrors.company}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="job-skills"
                  className="block text-sm font-medium text-slate-200"
                >
                  Required Skills (comma-separated){' '}
                  <span className="text-rose-400">*</span>
                </label>
                <input
                  id="job-skills"
                  type="text"
                  value={requiredSkills}
                  onChange={(e) => setRequiredSkills(e.target.value)}
                  aria-required="true"
                  aria-invalid={Boolean(formErrors.requiredSkills)}
                  placeholder="Node.js, Express, MongoDB, Docker"
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400"
                />
                {formErrors.requiredSkills && (
                  <p className="mt-1 text-xs text-rose-400">
                    {formErrors.requiredSkills}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="job-description"
                  className="block text-sm font-medium text-slate-200"
                >
                  Job Description <span className="text-rose-400">*</span>
                </label>
                <textarea
                  id="job-description"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  aria-required="true"
                  aria-invalid={Boolean(formErrors.description)}
                  placeholder="Summarize core responsibilities and technical expectations..."
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400"
                />
                {formErrors.description && (
                  <p className="mt-1 text-xs text-rose-400">
                    {formErrors.description}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60"
                >
                  {submitting ? 'Publishing...' : 'Publish Job Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
