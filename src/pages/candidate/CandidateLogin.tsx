import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { candidateLogin, getAssessment, getAssessments } from '../../services/api';
import { useCandidate } from '../../contexts/AuthContext';
import { Code2, User, Mail, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import { Assessment } from '../../types';

const CandidateLogin: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [assessmentId, setAssessmentId] = useState('');
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { setCandidate } = useCandidate();
  const navigate = useNavigate();

  useEffect(() => {
    getAssessments()
      .then((res) => setAssessments(res.data || []))
      .catch(() => setAssessments([]));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmedAssessmentId = assessmentId.trim();
    if (!trimmedAssessmentId) {
      setError('Please enter an assessment ID');
      return;
    }
    setLoading(true);
    try {
      await getAssessment(trimmedAssessmentId);
      const res = await candidateLogin(name, email);
      setCandidate({ id: res.data.id, name: res.data.name, email: res.data.email });
      navigate(`/assessment/${trimmedAssessmentId}`);
    } catch (loginError: any) {
      const detail = loginError?.response?.data?.detail;
      setError(detail || 'Assessment not found. Please check the assessment ID.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-200/30 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-slate-200/50 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-slate-900 rounded-2xl mb-4 shadow-xl">
            <Code2 className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-800">CodeAssess</h1>
          <p className="text-slate-500 mt-2">Take your coding assessment</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
          <h2 className="text-xl font-bold text-slate-800 mb-6">Enter your details</h2>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg mb-5 text-sm">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name *</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input
                  type="text"
                  name="candidate_name_no_autofill"
                  autoComplete="off"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  required
                  className="w-full border border-slate-300 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email Address *</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input
                  type="email"
                  name="candidate_email_no_autofill"
                  autoComplete="off"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="john@example.com"
                  required
                  className="w-full border border-slate-300 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Assessment ID *</label>
              <input
                type="text"
                name="assessment_id_no_autofill"
                autoComplete="off"
                value={assessmentId}
                onChange={(e) => setAssessmentId(e.target.value)}
                list="assessment-options"
                placeholder="Enter the assessment ID"
                required
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
              />
              {assessments.length > 0 && (
                <datalist id="assessment-options">
                  {assessments.map((assessment) => (
                    <option key={assessment.id} value={assessment.id}>
                      {assessment.title}
                    </option>
                  ))}
                </datalist>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold py-3 rounded-lg transition-all flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ArrowRight className="w-4 h-4" />
              )}
              {loading ? 'Starting...' : 'Start Assessment'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CandidateLogin;
