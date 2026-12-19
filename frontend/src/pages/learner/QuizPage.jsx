import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  XCircle,
  Award,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  BookOpen,
} from 'lucide-react';
import { quizApi } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Loader from '../../components/ui/Loader';

export default function QuizPage() {
  const [questions, setQuestions] = useState([]);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState(null);
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  const { data, isFetching, error, refetch } = useQuery({
    queryKey: ['quizQuestions'],
    queryFn: () => quizApi.getQuestions(5),
  });

  useEffect(() => {
    if (data && data.length > 0) {
      setQuestions(data);
      setCurrent(0);
      setAnswers({});
      setSubmitted(false);
      setResult(null);
    }
  }, [data]);

  const submitMutation = useMutation({
    mutationFn: (payload) => quizApi.submit(payload),
    onSuccess: (resData) => {
      setResult(resData);
      setSubmitted(true);
      queryClient.invalidateQueries({ queryKey: ['learnerMe'] });
      queryClient.invalidateQueries({ queryKey: ['quizHistory'] });
      queryClient.invalidateQueries({ queryKey: ['parentChild'] });
      addToast(
        resData.readyForTest
          ? `Score: ${resData.score}% — You're ready for the RTO test!`
          : `Quiz submitted! Score: ${resData.score}%`,
        resData.score >= 75 ? 'success' : 'info'
      );
    },
    onError: (err) => {
      addToast(err.message || 'Failed to submit quiz', 'error');
    },
  });

  const handleSubmit = () => {
    const answerList = questions.map((item) => ({
      questionId: item.id,
      selectedOption: answers[item.id] || '',
    }));
    submitMutation.mutate({ answers: answerList });
  };

  const handleRestart = async () => {
    setSubmitted(false);
    setResult(null);
    setAnswers({});
    setCurrent(0);
    await refetch();
  };

  if (isFetching && questions.length === 0) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center gap-3">
        <Loader size="lg" />
        <span className="text-slate-600 font-medium">Loading quiz questions...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center">
        <Card variant="solid" className="p-8">
          <p className="text-danger-600 font-medium mb-4">
            Failed to load quiz questions: {error.message}
          </p>
          <Button onClick={() => refetch()}>Retry</Button>
        </Card>
      </div>
    );
  }

  if (!questions.length) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  const q = questions[current];
  const questionText = q.question || q.question_text || '';
  const signImage = q.image_path || q.image_url || null;
  const selected = answers[q.id];
  const answeredCount = questions.filter((item) => !!answers[item.id]).length;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <Link
        to="/learner/me"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </Link>

      <Card variant="solid" className="p-6 sm:p-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-primary-600" />
              Road Sign & Signal Quiz
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {submitted
                ? 'Quiz completed — review your results below'
                : `Question ${current + 1} of ${questions.length} • ${answeredCount}/${questions.length} answered`}
            </p>
          </div>
          {!submitted && (
            <div className="flex gap-1.5">
              {questions.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrent(i)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-semibold transition-colors ${
                    i === current
                      ? 'bg-primary-600 text-white shadow-sm'
                      : answers[item.id]
                      ? 'bg-success-100 text-success-700 border border-success-200'
                      : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                  }`}
                  aria-label={`Go to question ${i + 1}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Progress Bar */}
        <div className="h-2 bg-slate-200 rounded-full overflow-hidden mb-6">
          <div
            className="h-full bg-gradient-to-r from-primary-500 to-purple-500 transition-all duration-300"
            style={{
              width: `${submitted ? 100 : ((current + 1) / questions.length) * 100}%`,
            }}
          />
        </div>

        {submitted && result ? (
          /* Result Screen */
          <div className="text-center">
            <div
              className={`text-5xl font-extrabold mb-1 ${
                result.score >= 75 ? 'text-success-600' : 'text-danger-600'
              }`}
            >
              {result.score}%
            </div>
            <p className="text-lg text-slate-700 font-medium mb-4">
              {result.correct} out of {result.total} correct
            </p>

            {result.readyForTest ? (
              <div className="mb-4">
                <Badge variant="success" size="lg" className="px-4 py-1.5">
                  <Award className="w-4 h-4" /> Ready for RTO Test!
                </Badge>
              </div>
            ) : (
              <div className="mb-4">
                <Badge variant="warning" size="lg" className="px-4 py-1.5">
                  Keep Practicing (need ≥75% across 3 quizzes)
                </Badge>
              </div>
            )}

            <p className="text-sm text-slate-500 mb-6">
              Overall Average:{' '}
              <span className="font-semibold text-slate-900">{result.avgScore}%</span> •{' '}
              {result.readyForTest ? 'Test ready' : 'Not yet test ready'}
            </p>

            <div className="space-y-3 mb-6 text-left">
              {result.results.map((r, i) => {
                const matched = questions.find((item) => item.id === Number(r.questionId));
                const text =
                  matched?.question || matched?.question_text || r.question_text || `Question ${i + 1}`;
                const picked = r.selected ?? r.selectedOption ?? answers[r.questionId] ?? '—';
                return (
                  <div
                    key={r.questionId || i}
                    className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 ${
                      r.correct
                        ? 'bg-success-50/70 border-success-200'
                        : 'bg-danger-50/70 border-danger-200'
                    }`}
                  >
                    <div className="text-sm">
                      <p className="font-semibold text-slate-900">
                        Q{i + 1}. {text}
                      </p>
                      <p className="text-xs text-slate-600 mt-1">
                        Your answer: <span className="font-medium">{picked}</span>
                        {!r.correct && r.correctAnswer && (
                          <>
                            {' '}
                            • Correct:{' '}
                            <span className="font-semibold text-success-700">
                              {r.correctAnswer}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                    {r.correct ? (
                      <CheckCircle2 className="w-5 h-5 text-success-600 flex-shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-danger-600 flex-shrink-0 mt-0.5" />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button onClick={handleRestart} loading={isFetching} className="flex-1">
                <RotateCcw className="w-4 h-4" /> Try Another Quiz
              </Button>
              <Link to="/learner/me" className="flex-1">
                <Button variant="outline" className="w-full">
                  Back to Dashboard
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          /* Question Screen */
          <div className="space-y-6">
            <div className="rounded-xl bg-slate-50 border border-slate-200 overflow-hidden">
              {signImage ? (
                <div className="flex flex-col items-center p-6">
                  <img
                    src={signImage}
                    alt={questionText}
                    className="w-40 h-40 sm:w-48 sm:h-48 object-contain"
                  />
                  <h2 className="text-lg font-semibold text-slate-900 mt-4 text-center">
                    {questionText}
                  </h2>
                </div>
              ) : (
                <div className="text-center p-8 sm:p-10">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-primary-100 text-primary-600 flex items-center justify-center">
                    <BookOpen className="w-8 h-8" />
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900">{questionText}</h2>
                </div>
              )}
              {q.scenario && (
                <div className="px-4 py-2.5 bg-slate-900 text-white/90 text-xs sm:text-sm text-center">
                  {q.scenario}
                </div>
              )}
            </div>

            {/* Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(q.options || []).map((opt, i) => {
                const isSelected = selected === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers((a) => ({ ...a, [q.id]: opt }))}
                    className={`p-4 rounded-xl border-2 text-left text-sm transition-all ${
                      isSelected
                        ? 'border-primary-600 bg-primary-50 text-primary-900 font-semibold shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-primary-300 hover:bg-slate-50'
                    }`}
                  >
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-slate-100 text-slate-700 font-bold text-xs mr-2">
                      {String.fromCharCode(65 + i)}
                    </span>
                    {opt}
                  </button>
                );
              })}
            </div>

            {/* Navigation */}
            <div className="flex justify-between items-center pt-4 border-t border-slate-100">
              <Button
                variant="ghost"
                onClick={() => setCurrent((c) => Math.max(0, c - 1))}
                disabled={current === 0}
              >
                <ArrowLeft className="w-4 h-4" /> Previous
              </Button>
              {current === questions.length - 1 ? (
                <Button
                  onClick={handleSubmit}
                  disabled={answeredCount < questions.length}
                  loading={submitMutation.isPending}
                >
                  Submit Quiz
                </Button>
              ) : (
                <Button
                  onClick={() => setCurrent((c) => Math.min(questions.length - 1, c + 1))}
                  disabled={!selected}
                >
                  Next <ArrowRight className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
