import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getJobs } from '../services/jobService';
import { getMyScans, uploadResumeScan } from '../services/scanService';
import Loader from '../components/ui/Loader';
import ErrorBanner from '../components/ui/ErrorBanner';
import EmptyState from '../components/ui/EmptyState';

const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5MB

function scoreBadgeClass(score) {
  if (score >= 80) {
    return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
  }
  if (score >= 60) {
    return 'border-sky-500/40 bg-sky-500/15 text-sky-300';
  }
  return 'border-amber-500/40 bg-amber-500/15 text-amber-300';
}

function progressBarColor(score) {
  if (score >= 80) return 'bg-emerald-400';
  if (score >= 60) return 'bg-sky-400';
  return 'bg-amber-400';
}

function ResumeScannerPage() {
  const [searchParams] = useSearchParams();
  const initialRoleId = searchParams.get('roleId') || '';

  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');
  const [selectedJobId, setSelectedJobId] = useState(initialRoleId);

  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [latestResult, setLatestResult] = useState(null);

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');

  const loadJobs = useCallback(async () => {
    setJobsLoading(true);
    setJobsError('');
    try {
      const { items } = await getJobs({ page: 1, limit: 50, sortBy: 'newest' });
      setJobs(items);
      if (items.length > 0) {
        const matchesInitial = items.some((job) => job._id === initialRoleId);
        setSelectedJobId(matchesInitial ? initialRoleId : items[0]._id);
      } else {
        setSelectedJobId('');
      }
    } catch (error) {
      setJobsError(
        error.normalizedMessage || error.message || 'Failed to load job roles.'
      );
    } finally {
      setJobsLoading(false);
    }
  }, [initialRoleId]);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const scans = await getMyScans();
      setHistory(scans);
    } catch (error) {
      setHistoryError(
        error.normalizedMessage ||
          error.message ||
          'Failed to load your resume scan history.'
      );
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    getJobs({ page: 1, limit: 50, sortBy: 'newest' })
      .then(({ items }) => {
        if (!active) return;
        setJobs(items);
        if (items.length > 0) {
          const matchesInitial = items.some((job) => job._id === initialRoleId);
          setSelectedJobId(matchesInitial ? initialRoleId : items[0]._id);
        } else {
          setSelectedJobId('');
        }
        setJobsError('');
      })
      .catch((error) => {
        if (!active) return;
        setJobsError(
          error.normalizedMessage || error.message || 'Failed to load job roles.'
        );
      })
      .finally(() => {
        if (active) setJobsLoading(false);
      });

    getMyScans()
      .then((scans) => {
        if (!active) return;
        setHistory(scans);
        setHistoryError('');
      })
      .catch((error) => {
        if (!active) return;
        setHistoryError(
          error.normalizedMessage ||
            error.message ||
            'Failed to load your resume scan history.'
        );
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialRoleId]);

  const handleFileChange = (event) => {
    const picked = event.target.files?.[0] || null;
    setFileError('');
    setScanError('');

    if (!picked) {
      setFile(null);
      return;
    }

    const isPdfMime = picked.type === 'application/pdf';
    const isPdfExt = picked.name.toLowerCase().endsWith('.pdf');
    if (!isPdfMime && !isPdfExt) {
      setFile(null);
      setFileError('Only PDF files (application/pdf) are allowed.');
      return;
    }

    if (picked.size > MAX_PDF_BYTES) {
      setFile(null);
      setFileError('File exceeds the 5MB maximum size limit.');
      return;
    }

    setFile(picked);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setScanError('');
    setFileError('');

    if (!selectedJobId) {
      setScanError('Please select a target Job Role first.');
      return;
    }

    if (!file) {
      setFileError('Please select a PDF resume (max 5MB) to upload.');
      return;
    }

    setScanning(true);
    try {
      const scan = await uploadResumeScan(file, selectedJobId);
      setLatestResult(scan);
      setHistory((prev) => [scan, ...prev]);
    } catch (error) {
      setScanError(
        error.normalizedMessage ||
          error.message ||
          'Failed to analyze resume. Please try again.'
      );
    } finally {
      setScanning(false);
    }
  };

  const selectedJob = jobs.find((job) => job._id === selectedJobId);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">
            AI Placement Coach
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Resume-to-JD Skill-Gap Scanner
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Upload your PDF resume against any active placement role for
            heuristic skill matching and feedback.
          </p>
        </div>

        <Link
          to="/student"
          className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
        >
          Back to Dashboard
        </Link>
      </div>

      {/* Upload Form + Latest Result Grid */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Upload Form Card */}
        <section
          aria-labelledby="scanner-form-heading"
          className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 lg:col-span-5"
        >
          <h2
            id="scanner-form-heading"
            className="text-lg font-semibold text-white"
          >
            Analyze Your Resume
          </h2>

          <div
            role="note"
            className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs font-medium text-amber-200"
          >
            AI-generated heuristic assessment, not an official corporate ATS score
          </div>

          {jobsLoading ? (
            <div className="mt-5">
              <Loader label="Loading active job roles..." />
            </div>
          ) : jobsError ? (
            <div className="mt-5">
              <ErrorBanner
                title="Could not load job roles"
                message={jobsError}
                onRetry={loadJobs}
              />
            </div>
          ) : jobs.length === 0 ? (
            <div className="mt-5">
              <EmptyState
                title="No active job roles available"
                subtitle="An Admin must create at least one active Job Role before you can run a resume scan."
              />
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="jobRole"
                  className="block text-sm font-medium text-slate-200"
                >
                  Target Job Role <span className="text-rose-400">*</span>
                </label>
                <select
                  id="jobRole"
                  name="jobRole"
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  aria-required="true"
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400"
                >
                  {jobs.map((job) => (
                    <option key={job._id} value={job._id}>
                      {job.title} — {job.company}
                    </option>
                  ))}
                </select>
                {selectedJob?.requiredSkills?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedJob.requiredSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-slate-800 bg-slate-950 px-2 py-0.5 text-[11px] text-slate-400"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="resumePdf"
                  className="block text-sm font-medium text-slate-200"
                >
                  Resume PDF (max 5MB) <span className="text-rose-400">*</span>
                </label>
                <input
                  id="resumePdf"
                  name="resume"
                  type="file"
                  accept="application/pdf"
                  aria-required="true"
                  aria-invalid={Boolean(fileError)}
                  onChange={handleFileChange}
                  className="mt-1.5 block w-full cursor-pointer rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-500/20 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-sky-300 hover:file:bg-sky-500/30"
                />
                {file && !fileError && (
                  <p className="mt-1.5 text-xs text-slate-400">
                    Ready: {file.name} ({(file.size / 1024).toFixed(1)} KB)
                  </p>
                )}
                {fileError && (
                  <p className="mt-1.5 text-xs text-rose-400">{fileError}</p>
                )}
              </div>

              <ErrorBanner title="Scan failed" message={scanError} />

              <button
                type="submit"
                disabled={scanning || !selectedJobId}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {scanning ? 'Scanning PDF Resume...' : 'Upload & Analyze Resume'}
              </button>

              {scanning && (
                <Loader label="Extracting PDF text and evaluating JD skill alignment..." />
              )}
            </form>
          )}
        </section>

        {/* Latest Scan Result Card */}
        <section
          aria-labelledby="latest-result-heading"
          className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 lg:col-span-7"
        >
          <h2
            id="latest-result-heading"
            className="text-lg font-semibold text-white"
          >
            Latest Heuristic Assessment
          </h2>

          {scanning ? (
            <div className="mt-6">
              <Loader
                variant="skeleton"
                rows={3}
                label="Generating skill-gap report..."
              />
            </div>
          ) : !latestResult ? (
            <div className="mt-6">
              <EmptyState
                title="No scan run in this session yet"
                subtitle="Select a target Job Role and upload your PDF resume on the left to view your score, matched skills, missing skills, and tailored feedback."
              />
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-white">
                    {latestResult.jobRoleId?.title || 'Target Role'}
                  </h3>
                  <p className="text-xs text-sky-400">
                    {latestResult.jobRoleId?.company || ''}
                  </p>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-sm font-bold ${scoreBadgeClass(
                    latestResult.heuristicScore
                  )}`}
                >
                  {latestResult.heuristicScore} / 100
                </span>
              </div>

              {/* Score Progress Bar */}
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Heuristic JD Alignment</span>
                  <span className="font-semibold text-slate-200">
                    {latestResult.heuristicScore}%
                  </span>
                </div>
                <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${progressBarColor(
                      latestResult.heuristicScore
                    )}`}
                    style={{ width: `${latestResult.heuristicScore}%` }}
                  />
                </div>
              </div>

              {/* Skills Pills */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                    Matched Skills ({latestResult.matchedSkills?.length || 0})
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {latestResult.matchedSkills?.length > 0 ? (
                      latestResult.matchedSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-200"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">
                        None matched yet
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-rose-500/25 bg-rose-950/20 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-rose-300">
                    Missing Skills ({latestResult.missingSkills?.length || 0})
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {latestResult.missingSkills?.length > 0 ? (
                      latestResult.missingSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full border border-amber-500/40 bg-rose-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-200"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-emerald-300">
                        No missing skills detected!
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Feedback */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Actionable Feedback
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                  {latestResult.feedback}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* My Scan History */}
      <section
        aria-labelledby="scan-history-heading"
        className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="scan-history-heading"
              className="text-lg font-semibold text-white"
            >
              My Scan History
            </h2>
            <p className="text-xs text-slate-400">
              Your saved resume evaluations ordered newest first.
            </p>
          </div>
          {!historyLoading && !historyError && (
            <span className="text-xs font-medium text-slate-400">
              {history.length} saved scan{history.length === 1 ? '' : 's'}
            </span>
          )}
        </div>

        <div className="mt-5">
          {historyLoading ? (
            <Loader
              variant="skeleton"
              rows={3}
              label="Loading your scan history..."
            />
          ) : historyError ? (
            <ErrorBanner
              title="Could not load scan history"
              message={historyError}
              onRetry={loadHistory}
            />
          ) : history.length === 0 ? (
            <EmptyState
              title="No saved resume scans yet"
              subtitle="Once you upload your first PDF resume above, your historical scores and skill-gap reports will appear here."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {history.map((scan) => (
                <article
                  key={scan._id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/75 p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-white">
                          {scan.jobRoleId?.title || 'Job Role'}
                        </h3>
                        <p className="text-xs text-sky-400">
                          {scan.jobRoleId?.company || 'Company'}
                        </p>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${scoreBadgeClass(
                          scan.heuristicScore
                        )}`}
                      >
                        {scan.heuristicScore}%
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {(scan.matchedSkills || []).map((skill) => (
                        <span
                          key={`m-${skill}`}
                          className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-200"
                        >
                          ✓ {skill}
                        </span>
                      ))}
                      {(scan.missingSkills || []).map((skill) => (
                        <span
                          key={`x-${skill}`}
                          className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] text-rose-200"
                        >
                          ✕ {skill}
                        </span>
                      ))}
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-slate-300">
                      {scan.feedback}
                    </p>
                  </div>

                  <p className="mt-3 border-t border-slate-800/80 pt-2 text-[11px] text-slate-500">
                    Scanned on{' '}
                    <time dateTime={scan.createdAt}>
                      {new Date(scan.createdAt).toLocaleString()}
                    </time>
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

export default ResumeScannerPage;
