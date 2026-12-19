import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getJobs } from '../services/jobService';
import { getMyScans, uploadResumeScan } from '../services/scanService';
import Loader from '../components/ui/Loader';
import ErrorBanner from '../components/ui/ErrorBanner';
import EmptyState from '../components/ui/EmptyState';

function computeScanSummary(scanList) {
  const totalScans = scanList.length;
  const averageScore =
    totalScans > 0
      ? Math.round(
          scanList.reduce((sum, scan) => sum + scan.heuristicScore, 0) /
            totalScans
        )
      : 0;
  return { totalScans, averageScore };
}

function scoreToneClass(score) {
  if (score >= 80) {
    return 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10';
  }
  if (score >= 60) {
    return 'text-sky-300 border-sky-500/30 bg-sky-500/10';
  }
  return 'text-amber-300 border-amber-500/30 bg-amber-500/10';
}

function StudentDashboard() {
  const { user } = useAuth();

  // Job Roles table state
  const [jobs, setJobs] = useState([]);
  const [allActiveJobs, setAllActiveJobs] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 5,
    totalPages: 1,
  });
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');

  // Scans & Summary state
  const [scans, setScans] = useState([]);
  const [summary, setSummary] = useState({ totalScans: 0, averageScore: 0 });
  const [scansLoading, setScansLoading] = useState(true);
  const [scansError, setScansError] = useState('');

  // Heuristic Analyzer state
  const [selectedJobId, setSelectedJobId] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState('');
  const [latestScan, setLatestScan] = useState(null);

  const loadJobs = useCallback(async () => {
    setJobsLoading(true);
    setJobsError('');
    try {
      const response = await getJobs({ page, limit: 5, search, sortBy });
      setJobs(response.items);
      setPagination(response.pagination);
    } catch (error) {
      setJobsError(error.message || 'Failed to load active job roles.');
    } finally {
      setJobsLoading(false);
    }
  }, [page, search, sortBy]);

  const loadScans = useCallback(async () => {
    setScansLoading(true);
    setScansError('');
    try {
      const scanList = await getMyScans();
      setScans(scanList);
      setSummary(computeScanSummary(scanList));
      if (scanList.length > 0) {
        setLatestScan((prev) => prev || scanList[0]);
      }
    } catch (error) {
      setScansError(
        error.normalizedMessage ||
          error.message ||
          'Failed to load resume scan history.'
      );
    } finally {
      setScansLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getJobs({ page, limit: 5, search, sortBy })
      .then((response) => {
        if (!active) return;
        setJobs(response.items);
        setPagination(response.pagination);
        setJobsError('');
      })
      .catch((error) => {
        if (!active) return;
        setJobsError(error.message || 'Failed to load active job roles.');
      })
      .finally(() => {
        if (active) setJobsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, search, sortBy]);

  useEffect(() => {
    let active = true;
    getJobs({ page: 1, limit: 50, sortBy: 'newest' })
      .then((response) => {
        if (!active) return;
        setAllActiveJobs(response.items);
        setSelectedJobId((prev) => prev || response.items[0]?._id || '');
      })
      .catch(() => {
        // Handled by primary table error banner if needed
      });

    getMyScans()
      .then((scanList) => {
        if (!active) return;
        setScans(scanList);
        setSummary(computeScanSummary(scanList));
        if (scanList.length > 0) {
          setLatestScan((prev) => prev || scanList[0]);
        }
        setScansError('');
      })
      .catch((error) => {
        if (!active) return;
        setScansError(
          error.normalizedMessage ||
            error.message ||
            'Failed to load resume scan history.'
        );
      })
      .finally(() => {
        if (active) setScansLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleAnalyzeSubmit = async (event) => {
    event.preventDefault();
    setAnalyzeError('');

    if (!selectedJobId) {
      setAnalyzeError('Please select a target Job Role before scanning.');
      return;
    }

    if (!resumeFile) {
      setAnalyzeError('Please attach a PDF resume (max 5MB).');
      return;
    }

    setAnalyzing(true);
    try {
      const createdScan = await uploadResumeScan(resumeFile, selectedJobId);
      setLatestScan(createdScan);
      await loadScans();
    } catch (error) {
      setAnalyzeError(
        error.normalizedMessage || error.message || 'Unable to analyze resume.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">
            Student Workspace
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Welcome back, {user?.name || 'Student'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Explore active placement roles, benchmark your resume against JDs,
            and practice technical mock interviews.
          </p>
        </div>
        <Link
          to="/mock-interview"
          className="inline-flex items-center justify-center rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
        >
          Start Mock Interview
        </Link>
      </div>

      {/* Overview Cards */}
      <section aria-label="Student readiness overview" className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Resume Scans Completed
          </p>
          <p className="mt-2 text-3xl font-bold text-white">
            {scansLoading ? '—' : summary.totalScans}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Heuristic skill-gap assessments saved
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Average Heuristic Score
          </p>
          <p className="mt-2 text-3xl font-bold text-sky-400">
            {scansLoading ? '—' : `${summary.averageScore}%`}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Across your target job applications
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Active Placement Roles
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-400">
            {allActiveJobs.length || pagination.total}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Open roles published by T&amp;P Cell
          </p>
        </div>
      </section>

      {/* Main Grid: Job Roles Table + Resume Heuristic Analyzer */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Job Roles Table */}
        <section
          aria-labelledby="jobs-table-heading"
          className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6 lg:col-span-7"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2
                id="jobs-table-heading"
                className="text-lg font-semibold text-white"
              >
                Active Job Roles
              </h2>
              <p className="text-xs text-slate-400">
                Search by title, company, or required skill.
              </p>
            </div>
            <span className="text-xs font-medium text-slate-400">
              {pagination.total} matching roles
            </span>
          </div>

          {/* Search & Sort Toolbar */}
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="job-search" className="sr-only">
                Search job roles
              </label>
              <input
                id="job-search"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search React, FinPulse, Docker..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400"
              />
            </div>

            <div>
              <label htmlFor="job-sort" className="sr-only">
                Sort job roles
              </label>
              <select
                id="job-sort"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="title_asc">Role title (A-Z)</option>
                <option value="company_asc">Company (A-Z)</option>
              </select>
            </div>
          </div>

          {/* Table Content */}
          <div className="mt-5">
            {jobsLoading ? (
              <Loader
                variant="skeleton"
                rows={4}
                label="Loading active job roles..."
              />
            ) : jobsError ? (
              <ErrorBanner
                title="Could not load job roles"
                message={jobsError}
                onRetry={loadJobs}
              />
            ) : jobs.length === 0 ? (
              <EmptyState
                title="No matching job roles"
                subtitle="Try clearing your search filter or check back once the T&P cell publishes new roles."
                actionLabel={search ? 'Clear search' : undefined}
                onAction={
                  search
                    ? () => {
                        setSearch('');
                        setPage(1);
                      }
                    : undefined
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                      <th className="pb-3 pr-4 font-semibold">Role &amp; Company</th>
                      <th className="pb-3 pr-4 font-semibold">Required Skills</th>
                      <th className="pb-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {jobs.map((job) => (
                      <tr key={job._id} className="align-top">
                        <td className="py-4 pr-4">
                          <p className="font-semibold text-white">{job.title}</p>
                          <p className="text-xs text-sky-400">{job.company}</p>
                          <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                            {job.description}
                          </p>
                        </td>
                        <td className="py-4 pr-4">
                          <div className="flex flex-wrap gap-1.5">
                            {job.requiredSkills.map((skill) => (
                              <span
                                key={skill}
                                className="rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 text-[11px] font-medium text-slate-300"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-4 text-right">
                          <div className="flex flex-col items-end gap-2">
                            <Link
                              to={`/resume-scanner?roleId=${encodeURIComponent(job._id)}`}
                              className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/20"
                            >
                              Scan Resume
                            </Link>
                            <Link
                              to={`/mock-interview?roleId=${encodeURIComponent(job._id)}`}
                              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                            >
                              Mock Interview
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Pagination Controls */}
          {!jobsLoading && !jobsError && pagination.total > 0 && (
            <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4 text-xs text-slate-400">
              <span>
                Page <strong className="text-slate-200">{pagination.page}</strong>{' '}
                of{' '}
                <strong className="text-slate-200">
                  {pagination.totalPages}
                </strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-semibold text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-semibold text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Resume-to-JD Heuristic Analyzer */}
        <section
          aria-labelledby="analyzer-heading"
          className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6 lg:col-span-5"
        >
          <h2 id="analyzer-heading" className="text-lg font-semibold text-white">
            Resume-to-JD Heuristic Analyzer
          </h2>

          {/* Required Heuristic Disclaimer */}
          <div
            role="note"
            className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs font-medium text-amber-200"
          >
            AI-generated heuristic assessment, not an official corporate ATS score
          </div>

          <form onSubmit={handleAnalyzeSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="analyzer-role"
                className="block text-sm font-medium text-slate-200"
              >
                Target Job Role <span className="text-rose-400">*</span>
              </label>
              <select
                id="analyzer-role"
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                aria-required="true"
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400"
              >
                {allActiveJobs.map((job) => (
                  <option key={job._id} value={job._id}>
                    {job.title} — {job.company}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="analyzer-pdf"
                className="block text-sm font-medium text-slate-200"
              >
                Upload Resume PDF (&lt;= 5MB){' '}
                <span className="text-rose-400">*</span>
              </label>
              <input
                id="analyzer-pdf"
                type="file"
                accept=".pdf,application/pdf"
                aria-required="true"
                onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                className="mt-1.5 block w-full cursor-pointer rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-500/20 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-sky-300 hover:file:bg-sky-500/30"
              />
              {resumeFile && (
                <p className="mt-1 text-xs text-slate-400">
                  Selected: {resumeFile.name} (
                  {(resumeFile.size / 1024).toFixed(1)} KB)
                </p>
              )}
            </div>

            <ErrorBanner
              title="Analysis error"
              message={analyzeError}
            />

            <button
              type="submit"
              disabled={analyzing}
              className="w-full rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {analyzing ? 'Running Heuristic Analysis...' : 'Analyze Resume Match'}
            </button>
          </form>

          {analyzing && (
            <Loader
              label="Extracting skills and evaluating job description fit..."
              className="mt-4"
            />
          )}

          {/* Latest Scan Result */}
          {!analyzing && latestScan && (
            <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/80 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Latest Scan Result
                  </p>
                  <h3 className="mt-0.5 text-sm font-semibold text-white">
                    {latestScan.jobRoleId?.title || latestScan.jobTitle || 'Target Role'}{' '}
                    •{' '}
                    {latestScan.jobRoleId?.company || latestScan.company || ''}
                  </h3>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-1 text-xs font-bold ${scoreToneClass(
                    latestScan.heuristicScore
                  )}`}
                >
                  {latestScan.heuristicScore}% Match
                </span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-sky-400 transition-all"
                  style={{ width: `${latestScan.heuristicScore}%` }}
                />
              </div>

              <div className="mt-4 space-y-3 text-xs">
                <div>
                  <p className="font-semibold text-emerald-300">
                    Matched Skills ({latestScan.matchedSkills.length})
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {latestScan.matchedSkills.length > 0 ? (
                      latestScan.matchedSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-200"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-400">None detected</span>
                    )}
                  </div>
                </div>

                <div>
                  <p className="font-semibold text-rose-300">
                    Missing / Gap Skills ({latestScan.missingSkills.length})
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {latestScan.missingSkills.length > 0 ? (
                      latestScan.missingSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-rose-200"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-emerald-300">
                        All listed skills matched!
                      </span>
                    )}
                  </div>
                </div>

                <p className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 leading-relaxed text-slate-300">
                  {latestScan.feedback}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Recent Scan History */}
      <section
        aria-labelledby="scan-history-heading"
        className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6"
      >
        <h2
          id="scan-history-heading"
          className="text-lg font-semibold text-white"
        >
          Recent Resume Scan History
        </h2>
        <div className="mt-4">
          {scansLoading ? (
            <Loader variant="skeleton" rows={2} label="Loading scan history..." />
          ) : scansError ? (
            <ErrorBanner
              title="Could not load scan history"
              message={scansError}
              onRetry={loadScans}
            />
          ) : scans.length === 0 ? (
            <EmptyState
              title="No resume scans yet"
              subtitle="Upload your PDF resume in the analyzer above to get your first heuristic skill-gap report."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {scans.map((scan) => (
                <article
                  key={scan._id}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        {scan.jobRoleId?.title || scan.jobTitle || 'Job Role'}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {scan.jobRoleId?.company || scan.company || ''}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-xs font-bold ${scoreToneClass(
                        scan.heuristicScore
                      )}`}
                    >
                      {scan.heuristicScore}%
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-300">
                    {scan.feedback}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default StudentDashboard;
