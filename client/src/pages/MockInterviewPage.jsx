import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getJobs } from '../services/jobService';
import {
  getInterviewById,
  getMyInterviews,
  startInterview,
  submitAnswer,
} from '../services/interviewService';
import Loader from '../components/ui/Loader';
import ErrorBanner from '../components/ui/ErrorBanner';
import EmptyState from '../components/ui/EmptyState';

const TOTAL_QUESTIONS = 5;

function scoreBadgeClass(score, scale = 10) {
  const pct = scale === 100 ? score : score * 10;
  if (pct >= 80) {
    return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
  }
  if (pct >= 60) {
    return 'border-sky-500/40 bg-sky-500/15 text-sky-300';
  }
  return 'border-amber-500/40 bg-amber-500/15 text-amber-300';
}

function MockInterviewPage() {
  const [searchParams] = useSearchParams();
  const initialRoleId = searchParams.get('roleId') || '';
  const sessionTopRef = useRef(null);

  // Roles selector state
  const [roles, setRoles] = useState([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [rolesError, setRolesError] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState(initialRoleId);

  // Active or inspected InterviewSession state
  const [session, setSession] = useState(null);
  const [answer, setAnswer] = useState('');
  const [answerError, setAnswerError] = useState('');
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadingSession, setLoadingSession] = useState(false);
  const [sessionError, setSessionError] = useState('');

  // Past sessions history state
  const [pastSessions, setPastSessions] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');

  const loadRoles = useCallback(async () => {
    setRolesLoading(true);
    setRolesError('');
    try {
      const { items } = await getJobs({ page: 1, limit: 50, sortBy: 'newest' });
      setRoles(items);
      if (items.length > 0) {
        const exists = items.some((r) => r._id === initialRoleId);
        setSelectedRoleId(exists ? initialRoleId : items[0]._id);
      } else {
        setSelectedRoleId('');
      }
    } catch (error) {
      setRolesError(
        error.normalizedMessage ||
          error.message ||
          'Failed to load interview job roles.'
      );
    } finally {
      setRolesLoading(false);
    }
  }, [initialRoleId]);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const sessions = await getMyInterviews();
      setPastSessions(sessions);
    } catch (error) {
      setHistoryError(
        error.normalizedMessage ||
          error.message ||
          'Failed to load past mock interview sessions.'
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
        setRoles(items);
        if (items.length > 0) {
          const exists = items.some((r) => r._id === initialRoleId);
          setSelectedRoleId(exists ? initialRoleId : items[0]._id);
        } else {
          setSelectedRoleId('');
        }
        setRolesError('');
      })
      .catch((error) => {
        if (!active) return;
        setRolesError(
          error.normalizedMessage ||
            error.message ||
            'Failed to load interview job roles.'
        );
      })
      .finally(() => {
        if (active) setRolesLoading(false);
      });

    getMyInterviews()
      .then((sessions) => {
        if (!active) return;
        setPastSessions(sessions);
        setHistoryError('');
      })
      .catch((error) => {
        if (!active) return;
        setHistoryError(
          error.normalizedMessage ||
            error.message ||
            'Failed to load past mock interview sessions.'
        );
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialRoleId]);

  const handleStartInterview = async () => {
    if (!selectedRoleId) {
      setSessionError('Please select an active job role to start.');
      return;
    }

    setStarting(true);
    setSessionError('');
    setAnswerError('');
    try {
      const newSession = await startInterview(selectedRoleId);
      setSession(newSession);
      setAnswer('');
      setPastSessions((prev) => [newSession, ...prev]);
    } catch (error) {
      setSessionError(
        error.normalizedMessage ||
          error.message ||
          'Failed to start mock interview session.'
      );
    } finally {
      setStarting(false);
    }
  };

  const handleSubmitAnswer = async (event) => {
    event.preventDefault();
    if (!session) return;

    const trimmed = answer.trim();
    if (trimmed.length < 5) {
      setAnswerError('Please write at least 5 characters before submitting.');
      return;
    }
    if (trimmed.length > 3000) {
      setAnswerError('Answer must be at most 3000 characters.');
      return;
    }

    setSubmitting(true);
    setAnswerError('');
    setSessionError('');
    try {
      const updatedSession = await submitAnswer(session._id, trimmed);
      setSession(updatedSession);
      setAnswer('');
      setPastSessions((prev) =>
        prev.map((item) =>
          item._id === updatedSession._id ? updatedSession : item
        )
      );
    } catch (error) {
      setSessionError(
        error.normalizedMessage ||
          error.message ||
          'Could not evaluate your response.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleInspectSession = async (sessionId) => {
    setLoadingSession(true);
    setSessionError('');
    setAnswerError('');
    try {
      const loaded = await getInterviewById(sessionId);
      setSession(loaded);
      setAnswer('');
      sessionTopRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    } catch (error) {
      setSessionError(
        error.normalizedMessage ||
          error.message ||
          'Failed to load interview session.'
      );
    } finally {
      setLoadingSession(false);
    }
  };

  const handleStartNewInterview = () => {
    setSession(null);
    setAnswer('');
    setAnswerError('');
    setSessionError('');
  };

  const isCompleted = session?.status === 'completed';
  const turns = session?.turns || [];
  const currentTurnNumber = turns.length;
  const completedTurns = isCompleted ? turns : turns.slice(0, -1);
  const activeTurn = !isCompleted && turns.length > 0 ? turns[turns.length - 1] : null;
  const answeredCount = isCompleted ? turns.length : Math.max(0, turns.length - 1);
  const progressPercent = Math.min(
    100,
    Math.round((answeredCount / TOTAL_QUESTIONS) * 100)
  );

  return (
    <div
      ref={sessionTopRef}
      className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8"
    >
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">
            AI Technical Coach
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Multi-Turn AI Mock Interview
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Practice 5 adaptive technical &amp; behavioral questions tailored to
            your target campus placement role.
          </p>
        </div>

        <Link
          to="/student"
          className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
        >
          Back to Dashboard
        </Link>
      </div>

      <ErrorBanner title="Interview error" message={sessionError} />

      {loadingSession && <Loader label="Loading interview session..." />}

      {/* Start View (when no active/inspected session) */}
      {!session && !loadingSession && (
        <section
          aria-labelledby="start-interview-heading"
          className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6"
        >
          <h2
            id="start-interview-heading"
            className="text-lg font-semibold text-white"
          >
            Start a New Mock Interview
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Select an active placement role to generate Question 1 of 5.
          </p>

          <div className="mt-5">
            {rolesLoading ? (
              <Loader label="Loading active job roles..." />
            ) : rolesError ? (
              <ErrorBanner
                title="Could not load roles"
                message={rolesError}
                onRetry={loadRoles}
              />
            ) : roles.length === 0 ? (
              <EmptyState
                title="No active job roles available"
                subtitle="An Admin must publish at least one active Job Role before starting a mock interview."
              />
            ) : (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <label
                    htmlFor="interviewJobRole"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Target Job Role
                  </label>
                  <select
                    id="interviewJobRole"
                    value={selectedRoleId}
                    onChange={(e) => setSelectedRoleId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400"
                  >
                    {roles.map((role) => (
                      <option key={role._id} value={role._id}>
                        {role.title} — {role.company}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  disabled={starting || !selectedRoleId}
                  onClick={handleStartInterview}
                  className="rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {starting ? 'Starting Interview...' : 'Start Mock Interview'}
                </button>
              </div>
            )}
          </div>

          {starting && (
            <Loader
              label="Generating your opening interview question..."
              className="mt-4"
            />
          )}
        </section>
      )}

      {/* Active Session OR Completed Summary View */}
      {session && !loadingSession && (
        <section
          aria-label="Mock interview session"
          className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-6"
        >
          {/* Header + Progress Indicator */}
          <div className="border-b border-slate-800 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  {session.jobRoleId?.title || 'Job Role'} •{' '}
                  {session.jobRoleId?.company || 'Company'}
                </h2>
                {session.jobRoleId?.requiredSkills?.length > 0 && (
                  <p className="mt-0.5 text-xs text-slate-400">
                    Skills: {session.jobRoleId.requiredSkills.join(', ')}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
                  {isCompleted
                    ? `Completed (${TOTAL_QUESTIONS} of ${TOTAL_QUESTIONS})`
                    : `Question ${currentTurnNumber} of ${TOTAL_QUESTIONS}`}
                </span>
                <button
                  type="button"
                  onClick={handleStartNewInterview}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-semibold text-slate-300 transition hover:bg-slate-800"
                >
                  Exit / New
                </button>
              </div>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-indigo-400 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Completed Summary Banner */}
          {isCompleted && (
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/25 p-6 text-center">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">
                Interview Session Complete
              </p>
              <div className="mt-2 flex items-center justify-center gap-3">
                <h3 className="text-3xl font-bold text-white">
                  Overall Score: {session.overallScore} / 100
                </h3>
              </div>
              <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300">
                Review the complete turn-by-turn breakdown below, or start a new
                mock interview for another role.
              </p>
              <button
                type="button"
                onClick={handleStartNewInterview}
                className="mt-5 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
              >
                Start New Interview
              </button>
            </div>
          )}

          {/* Previous / Evaluated Turns */}
          {completedTurns.length > 0 && (
            <div className="space-y-5">
              {completedTurns.map((turn, idx) => (
                <article
                  key={`turn-${idx}`}
                  className="space-y-3 rounded-2xl border border-slate-800/90 bg-slate-950/60 p-4"
                >
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                      Question {idx + 1} of {TOTAL_QUESTIONS}
                    </p>
                    <p className="mt-1 text-sm font-medium text-white">
                      {turn.question}
                    </p>
                  </div>

                  <div className="rounded-xl border border-sky-500/25 bg-sky-500/10 p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                      Your Answer
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-slate-100">
                      {turn.answer}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                        AI Feedback
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${scoreBadgeClass(
                          turn.score,
                          10
                        )}`}
                      >
                        Score: {turn.score} / 10
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                      {turn.feedback}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Active Question + Answer Form */}
          {activeTurn && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-indigo-500/40 bg-indigo-950/20 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                  Question {currentTurnNumber} of {TOTAL_QUESTIONS}
                </p>
                <p className="mt-2 text-base font-medium leading-relaxed text-white">
                  {activeTurn.question}
                </p>
              </div>

              <form onSubmit={handleSubmitAnswer} noValidate className="space-y-3">
                <div>
                  <label
                    htmlFor="answer"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Your Answer <span className="text-rose-400">*</span>
                  </label>
                  <textarea
                    id="answer"
                    name="answer"
                    rows={5}
                    value={answer}
                    onChange={(e) => {
                      setAnswer(e.target.value);
                      if (answerError) setAnswerError('');
                    }}
                    aria-required="true"
                    aria-invalid={Boolean(answerError)}
                    placeholder="Explain your approach clearly: architecture, trade-offs, validation, and concrete examples..."
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400"
                  />
                  <div className="mt-1 flex items-center justify-between text-xs">
                    {answerError ? (
                      <p className="text-rose-400">{answerError}</p>
                    ) : (
                      <span className="text-slate-400">
                        Minimum 5 characters • Maximum 3000 characters
                      </span>
                    )}
                    <span className="text-slate-500">{answer.length}/3000</span>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? 'Evaluating Answer...' : 'Submit Answer'}
                  </button>
                </div>

                {submitting && (
                  <Loader label="Grading your response and preparing the next question..." />
                )}
              </form>
            </div>
          )}
        </section>
      )}

      {/* Past Interview Sessions List */}
      <section
        aria-labelledby="past-interviews-heading"
        className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="past-interviews-heading"
              className="text-lg font-semibold text-white"
            >
              Past Mock Interview Sessions
            </h2>
            <p className="text-xs text-slate-400">
              Click any session to inspect its full Q&amp;A transcript or resume
              an in-progress interview.
            </p>
          </div>
          {!historyLoading && !historyError && (
            <span className="text-xs font-medium text-slate-400">
              {pastSessions.length} session{pastSessions.length === 1 ? '' : 's'}
            </span>
          )}
        </div>

        <div className="mt-5">
          {historyLoading ? (
            <Loader
              variant="skeleton"
              rows={3}
              label="Loading past mock interview sessions..."
            />
          ) : historyError ? (
            <ErrorBanner
              title="Could not load past sessions"
              message={historyError}
              onRetry={loadHistory}
            />
          ) : pastSessions.length === 0 ? (
            <EmptyState
              title="No mock interviews yet"
              subtitle="Start a 5-question interview above to build your practice history."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {pastSessions.map((item) => {
                const isSelected = session?._id === item._id;
                const itemCompleted = item.status === 'completed';
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => handleInspectSession(item._id)}
                    className={`flex w-full flex-col justify-between rounded-xl border p-4 text-left transition ${
                      isSelected
                        ? 'border-sky-400 bg-sky-500/10'
                        : 'border-slate-800 bg-slate-950/75 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex w-full items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {item.jobRoleId?.title || 'Job Role'}
                        </p>
                        <p className="text-xs text-sky-400">
                          {item.jobRoleId?.company || 'Company'}
                        </p>
                      </div>

                      {itemCompleted ? (
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${scoreBadgeClass(
                            item.overallScore,
                            100
                          )}`}
                        >
                          {item.overallScore}%
                        </span>
                      ) : (
                        <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                          In Progress ({item.turns?.length || 1}/5)
                        </span>
                      )}
                    </div>

                    <p className="mt-3 text-[11px] text-slate-500">
                      {new Date(item.createdAt).toLocaleString()} •{' '}
                      {itemCompleted ? 'Click to review' : 'Click to resume'}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default MockInterviewPage;
