import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getCandidateAssessment, runCode, startAssessment, submitCode } from '../../services/api';
import { useCandidate } from '../../contexts/AuthContext';
import { ArrowLeft, Clock, Play, Send, Loader2, Code2, Terminal } from 'lucide-react';
import { Question, TestCase } from '../../types';

const LANGUAGES = [
  { value: 'python', label: 'Python 3' },
  { value: 'javascript', label: 'JavaScript (Node)' },
  { value: 'cpp', label: 'C++' },
  { value: 'java', label: 'Java' },
];

const AssessmentPage: React.FC = () => {
  const { assessmentId } = useParams<{ assessmentId: string }>();
  const { candidate } = useCandidate();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [language, setLanguage] = useState('python');
  const [codeByQuestion, setCodeByQuestion] = useState<Record<string, string>>({});
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<string>('');
  const [assessment, setAssessment] = useState<any>(null);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>('');
  const [sampleInput, setSampleInput] = useState('');
  const [submittedQuestions, setSubmittedQuestions] = useState<Record<string, number>>({});

  const questions: Question[] = assessment?.questions || [];
  const selectedQuestion = questions.find((q) => q.id === selectedQuestionId) || questions[0] || null;
  const selectedCode = selectedQuestion ? codeByQuestion[selectedQuestion.id] || '# Write your solution here\n\n' : '';
  const sampleTestCases: TestCase[] = selectedQuestion?.sample_test_cases || [];

  useEffect(() => {
    if (!candidate) {
      navigate('/');
      return;
    }

    if (!assessmentId) {
      setError('Invalid assessment ID');
      setLoading(false);
      return;
    }

    startAssessment(assessmentId, candidate.id).catch(() => undefined);

    getCandidateAssessment(assessmentId)
      .then((res) => {
        const data = res.data;
        setAssessment(data);
        const questionList = data.questions || [];
        if (questionList.length) {
          setSelectedQuestionId(questionList[0].id);
        }
      })
      .catch((loadError) => {
        const detail = loadError?.response?.data?.detail;
        setError(detail || `Failed to load assessment ${assessmentId}. Please check the assessment ID.`);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [candidate, navigate, assessmentId]);

  useEffect(() => {
    if (!selectedQuestion) {
      setSampleInput('');
      return;
    }

    setCodeByQuestion((current) => ({
      ...current,
      [selectedQuestion.id]: current[selectedQuestion.id] || '# Write your solution here\n\n',
    }));
    setSampleInput(sampleTestCases[0]?.input_data || '');
    setOutput('');
  }, [selectedQuestionId, selectedQuestion?.id]);

  const updateSelectedCode = (nextCode: string) => {
    if (!selectedQuestion) {
      return;
    }

    setCodeByQuestion((current) => ({
      ...current,
      [selectedQuestion.id]: nextCode,
    }));
  };

  const handleRun = async () => {
    if (!selectedQuestion) {
      setOutput('No question selected to run.');
      return;
    }

    setRunning(true);
    setOutput('');
    try {
      const res = await runCode({ code: selectedCode, language, input_data: sampleInput });
      setOutput(res.data.error || res.data.output || '(no output)');
    } catch {
      setOutput('Failed to run code');
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedQuestionId) {
      setOutput('No question selected to submit.');
      return;
    }

    if (!candidate?.id) {
      setOutput('Candidate session is missing. Please go back to login and start again.');
      return;
    }

    if (!assessmentId) {
      setOutput('Assessment ID is missing. Please go back to login and start again.');
      return;
    }

    setRunning(true);
    try {
      const res = await submitCode({
        candidate_id: candidate.id,
        question_id: selectedQuestionId,
        assessment_id: assessmentId,
        language,
        code: selectedCode,
      });
      setSubmittedQuestions((current) => ({
        ...current,
        [selectedQuestionId]: res.data.score,
      }));
      setOutput(
        `Submitted. Score: ${res.data.score}/${res.data.marks}. Passed ${res.data.passed_count}/${res.data.total_test_cases} test case(s).`
      );
    } catch (submitError: any) {
      const detail = submitError?.response?.data?.detail;
      setOutput(
        typeof detail === 'string'
          ? detail
          : detail
            ? JSON.stringify(detail, null, 2)
            : 'Failed to submit'
      );
    } finally {
      setRunning(false);
    }
  };

  if (loading || !candidate) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col text-white">
      <header className="bg-slate-800 border-b border-slate-700 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center">
            <Code2 className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="font-semibold text-sm">CodeAssess</p>
            <p className="text-xs text-slate-400">{candidate.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-amber-400 font-mono text-sm">
          <Clock size={15} />
          Time remaining
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <div className="w-2/5 border-r border-slate-700 overflow-y-auto p-5 bg-slate-800">
          <h2 className="font-bold text-lg mb-4">{assessment?.title || 'Assessment Details'}</h2>
          {error && <p className="text-red-400">{error}</p>}
          {!assessment ? (
            <div className="mt-4 space-y-4">
              <p className="text-slate-300 text-sm leading-relaxed">
                The code editor unlocks after a valid assessment with at least one question loads.
              </p>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="inline-flex items-center gap-2 rounded bg-slate-700 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-600"
              >
                <ArrowLeft size={14} />
                Back to login
              </button>
            </div>
          ) : (
            <>
              <div className="text-slate-300 text-sm leading-relaxed mb-4">
                <p>
                  <span className="font-semibold">Assessment ID:</span>{' '}
                  <code className="bg-slate-700 px-2 py-1 rounded">{assessmentId}</code>
                </p>
                <p className="mt-3">
                  <span className="font-semibold">Description:</span>{' '}
                  {assessment.description || 'No description available.'}
                </p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-slate-200 mb-2">Select Question</label>
                <select
                  value={selectedQuestionId}
                  onChange={(e) => setSelectedQuestionId(e.target.value)}
                  className="w-full bg-slate-700 border border-slate-600 rounded px-3 py-2 text-sm text-white"
                >
                  {questions.map((q) => (
                    <option key={q.id} value={q.id}>
                      {submittedQuestions[q.id] !== undefined ? '[submitted] ' : ''}
                      {q.title || q.id}
                    </option>
                  ))}
                </select>
              </div>

              {selectedQuestion ? (
                <div className="text-slate-300 text-sm leading-relaxed">
                  <div className="mb-4 rounded border border-slate-700 bg-slate-900/40 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-semibold text-slate-100">{selectedQuestion.title}</p>
                      <span className="rounded bg-slate-700 px-2 py-0.5 text-xs text-slate-200">
                        {selectedQuestion.marks} marks
                      </span>
                    </div>
                    {submittedQuestions[selectedQuestion.id] !== undefined && (
                      <p className="mt-2 text-xs text-emerald-300">
                        Submitted score: {submittedQuestions[selectedQuestion.id]}/{selectedQuestion.marks}
                      </p>
                    )}
                  </div>

                  <div className="space-y-4">
                    <section>
                      <p className="mb-1 font-semibold text-slate-100">Problem</p>
                      <p className="whitespace-pre-wrap">{selectedQuestion.problem_statement || 'No problem statement provided.'}</p>
                    </section>
                    {selectedQuestion.input_format && (
                      <section>
                        <p className="mb-1 font-semibold text-slate-100">Input Format</p>
                        <p className="whitespace-pre-wrap">{selectedQuestion.input_format}</p>
                      </section>
                    )}
                    {selectedQuestion.output_format && (
                      <section>
                        <p className="mb-1 font-semibold text-slate-100">Output Format</p>
                        <p className="whitespace-pre-wrap">{selectedQuestion.output_format}</p>
                      </section>
                    )}
                    {selectedQuestion.constraints && (
                      <section>
                        <p className="mb-1 font-semibold text-slate-100">Constraints</p>
                        <p className="whitespace-pre-wrap">{selectedQuestion.constraints}</p>
                      </section>
                    )}
                    {sampleTestCases.length > 0 && (
                      <section>
                        <p className="mb-2 font-semibold text-slate-100">Sample Tests</p>
                        <div className="space-y-2">
                          {sampleTestCases.map((testCase, index) => (
                            <button
                              key={testCase.id}
                              type="button"
                              onClick={() => setSampleInput(testCase.input_data)}
                              className="block w-full rounded border border-slate-700 bg-slate-900/50 p-3 text-left hover:border-blue-500"
                            >
                              <span className="text-xs font-semibold text-slate-400">Sample {index + 1}</span>
                              <pre className="mt-2 overflow-auto text-xs text-slate-200">Input: {testCase.input_data || '(empty)'}</pre>
                              <pre className="mt-1 overflow-auto text-xs text-emerald-300">
                                Expected: {testCase.expected_output || '(empty)'}
                              </pre>
                            </button>
                          ))}
                        </div>
                      </section>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-slate-300 text-sm leading-relaxed">
                  This assessment has no questions yet. Ask the admin to upload questions before starting.
                </p>
              )}
            </>
          )}
        </div>

        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="bg-slate-800 border-b border-slate-700 px-4 py-2 flex items-center justify-between">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-slate-700 border border-slate-600 text-white text-sm rounded px-2 py-1"
            >
              {LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>{l.label}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <button
                onClick={handleRun}
                disabled={running || !selectedQuestion}
                className="flex items-center gap-1.5 bg-slate-700 hover:bg-slate-600 px-3 py-1.5 rounded text-sm"
              >
                {running ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                Run
              </button>
              <button
                onClick={handleSubmit}
                disabled={running || !selectedQuestion}
                className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded text-sm"
              >
                {running ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                Submit
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 bg-slate-900">
            <textarea
              value={selectedCode}
              onChange={(e) => updateSelectedCode(e.target.value)}
              disabled={!selectedQuestion}
              className="w-full h-full bg-slate-900 text-slate-100 font-mono text-sm p-3 resize-none focus:outline-none border-none disabled:cursor-not-allowed disabled:text-slate-500"
              placeholder={selectedQuestion ? 'Write your code here...' : 'Load an assessment question before writing code.'}
              spellCheck="false"
            />
          </div>

          <div className="border-t border-slate-700 bg-slate-800 p-3" style={{ height: '176px' }}>
            <label className="mb-2 block text-xs font-medium text-slate-400">Run input</label>
            <textarea
              value={sampleInput}
              onChange={(e) => setSampleInput(e.target.value)}
              disabled={!selectedQuestion}
              className="mb-3 h-14 w-full resize-none rounded border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="Input for Run"
              spellCheck="false"
            />
            <div className="flex items-center gap-2 mb-2 text-slate-400">
              <Terminal size={13} />
              <span className="text-xs font-medium">Output</span>
            </div>
            <pre className="text-xs font-mono text-emerald-300 overflow-auto max-h-12">
              {output || '(no output)'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssessmentPage;
