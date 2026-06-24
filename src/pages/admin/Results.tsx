import React, { useEffect, useMemo, useState } from 'react';
import { Award, BarChart3, Code2, Loader2, RefreshCw, Search, Users } from 'lucide-react';
import { getResults } from '../../services/api';
import { ResultEntry, ResultStats } from '../../types';

const emptyStats: ResultStats = {
  total_candidates: 0,
  average_score: 0,
  highest_score: 0,
  lowest_score: 0,
};

const Results: React.FC = () => {
  const [results, setResults] = useState<ResultEntry[]>([]);
  const [stats, setStats] = useState<ResultStats>(emptyStats);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [assessmentId, setAssessmentId] = useState('all');
  const [selectedKey, setSelectedKey] = useState('');

  const loadResults = async () => {
    setLoading(true);
    setMessage('');

    try {
      const res = await getResults();
      const nextResults = res.data?.results || [];
      setResults(nextResults);
      setStats(res.data?.stats || emptyStats);
      setSelectedKey((current) => current || resultKey(nextResults[0]));
    } catch (error: any) {
      setMessage(error?.response?.data?.detail || 'Failed to load results.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResults();
  }, []);

  const assessments = useMemo(() => {
    const byId = new Map<string, string>();
    results.forEach((result) => byId.set(result.assessment_id, result.assessment_title));
    return Array.from(byId.entries()).map(([id, title]) => ({ id, title }));
  }, [results]);

  const filteredResults = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return results.filter((result) => {
      const matchesAssessment = assessmentId === 'all' || result.assessment_id === assessmentId;
      const matchesQuery =
        !normalizedQuery ||
        result.candidate_name.toLowerCase().includes(normalizedQuery) ||
        result.candidate_email.toLowerCase().includes(normalizedQuery) ||
        result.assessment_title.toLowerCase().includes(normalizedQuery);

      return matchesAssessment && matchesQuery;
    });
  }, [assessmentId, query, results]);

  const selectedResult =
    filteredResults.find((result) => resultKey(result) === selectedKey) || filteredResults[0] || null;

  useEffect(() => {
    if (filteredResults.length && !filteredResults.some((result) => resultKey(result) === selectedKey)) {
      setSelectedKey(resultKey(filteredResults[0]));
    }
  }, [filteredResults, selectedKey]);

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Results</h1>
            <p className="mt-2 text-sm text-slate-600">Review submitted tests, scores, and candidate code.</p>
          </div>
          <button
            type="button"
            onClick={loadResults}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
            Refresh
          </button>
        </div>

        <div className="mb-6 grid gap-4 md:grid-cols-4">
          <StatCard icon={Users} label="Candidates" value={stats.total_candidates} />
          <StatCard icon={BarChart3} label="Average" value={stats.average_score} />
          <StatCard icon={Award} label="Highest" value={stats.highest_score} />
          <StatCard icon={Code2} label="Lowest" value={stats.lowest_score} />
        </div>

        <div className="mb-6 grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm lg:grid-cols-[1fr_260px]">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search candidate, email, or assessment"
              className="w-full rounded-lg border border-slate-300 py-2 pl-10 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>
          <select
            value={assessmentId}
            onChange={(event) => setAssessmentId(event.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All assessments</option>
            {assessments.map((assessment) => (
              <option key={assessment.id} value={assessment.id}>
                {assessment.title}
              </option>
            ))}
          </select>
        </div>

        {message && <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{message}</p>}

        {loading ? (
          <div className="flex min-h-64 items-center justify-center rounded-lg border border-slate-200 bg-white">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          </div>
        ) : filteredResults.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-600 shadow-sm">
            No submissions found yet. Ask a student to submit at least one question, then refresh this page.
          </div>
        ) : (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(420px,0.9fr)]">
            <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Rank</th>
                      <th className="px-4 py-3">Candidate</th>
                      <th className="px-4 py-3">Assessment</th>
                      <th className="px-4 py-3">Score</th>
                      <th className="px-4 py-3">Percent</th>
                      <th className="px-4 py-3">Fullscreen Exits</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredResults.map((result) => {
                      const active = selectedResult && resultKey(selectedResult) === resultKey(result);
                      return (
                        <tr
                          key={resultKey(result)}
                          onClick={() => setSelectedKey(resultKey(result))}
                          className={`cursor-pointer transition ${active ? 'bg-blue-50' : 'hover:bg-slate-50'}`}
                        >
                          <td className="px-4 py-3 font-semibold text-slate-900">#{result.rank}</td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{result.candidate_name}</p>
                            <p className="text-xs text-slate-500">{result.candidate_email}</p>
                          </td>
                          <td className="px-4 py-3 text-slate-700">{result.assessment_title}</td>
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            {result.total_score}/{result.total_marks}
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                              {result.percentage}%
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={[
                                'rounded px-2 py-1 text-xs font-semibold',
                                result.fullscreen_exit_count > 0
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-50 text-emerald-700',
                              ].join(' ')}
                            >
                              {result.fullscreen_exit_count}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {selectedResult && (
              <aside className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-5">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Selected Submission</p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">{selectedResult.candidate_name}</h2>
                  <p className="text-sm text-slate-600">{selectedResult.assessment_title}</p>
                </div>

                <div className="mb-5 grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
                  <Metric label="Score" value={`${selectedResult.total_score}/${selectedResult.total_marks}`} />
                  <Metric label="Percent" value={`${selectedResult.percentage}%`} />
                  <Metric label="Rank" value={`#${selectedResult.rank}`} />
                  <Metric label="Fullscreen Exits" value={`${selectedResult.fullscreen_exit_count}`} />
                </div>

                <div className="space-y-4">
                  {selectedResult.question_results.map((question) => (
                    <div key={question.submission_id || question.question_id} className="rounded-lg border border-slate-200 p-4">
                      <div className="mb-3 flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-900">{question.question_title}</p>
                          {question.attempt_count > 0 ? (
                            <>
                              <p className="mt-1 text-xs text-slate-500">
                                Scored attempt: {question.language || 'Unknown language'} · Passed {question.passed_count}, Failed {question.failed_count}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                Best of {question.attempt_count} attempt{question.attempt_count === 1 ? '' : 's'} · {formatDate(question.submitted_at)}
                              </p>
                            </>
                          ) : (
                            <p className="mt-1 text-xs font-semibold text-amber-600">Not submitted</p>
                          )}
                        </div>
                        <span className="rounded bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
                          {question.score}/{question.marks}
                        </span>
                      </div>
                      <pre className="max-h-64 overflow-auto rounded-lg bg-slate-950 p-3 text-xs text-slate-100">
                        {question.code || '// No code saved'}
                      </pre>
                      {question.attempts.length > 1 && (
                        <details className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                          <summary className="cursor-pointer text-xs font-semibold text-slate-700">
                            View all attempts, newest first
                          </summary>
                          <div className="mt-3 space-y-3">
                            {question.attempts.map((attempt, index) => (
                              <div key={attempt.submission_id || `${attempt.question_id}-${index}`} className="rounded border border-slate-200 bg-white p-3">
                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                                  <span className="font-semibold text-slate-700">
                                    Attempt {question.attempts.length - index}
                                  </span>
                                  <span className="text-slate-500">{formatDate(attempt.submitted_at)}</span>
                                  <span className="rounded bg-slate-100 px-2 py-1 font-semibold text-slate-700">
                                    {attempt.score}/{attempt.marks}
                                  </span>
                                </div>
                                <pre className="max-h-48 overflow-auto rounded bg-slate-950 p-3 text-xs text-slate-100">
                                  {attempt.code || '// No code saved'}
                                </pre>
                              </div>
                            ))}
                          </div>
                        </details>
                      )}
                    </div>
                  ))}
                </div>
              </aside>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const resultKey = (result?: ResultEntry) => {
  if (!result) {
    return '';
  }
  return `${result.candidate_id}:${result.assessment_id}`;
};

const formatDate = (value?: string | null) => {
  if (!value) {
    return 'Time not recorded';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString();
};

const StatCard: React.FC<{ icon: React.ElementType; label: string; value: number }> = ({ icon: Icon, label, value }) => (
  <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
    <div className="flex items-center justify-between">
      <p className="text-sm font-medium text-slate-600">{label}</p>
      <Icon className="h-5 w-5 text-blue-600" />
    </div>
    <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
  </div>
);

const Metric: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="rounded-lg bg-slate-50 p-3">
    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
    <p className="mt-1 font-bold text-slate-900">{value}</p>
  </div>
);

export default Results;
