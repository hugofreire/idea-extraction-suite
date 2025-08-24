import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';

interface Problem {
  id: string;
  description: string;
  severity: number;
  frequency_indicators: string[];
  context_snippet: string;
  potential_keywords: string[];
}

interface TrendEvaluation {
  problem_id: string;
  problem_description: string;
  evaluation_result: {
    error?: string;
    failed?: boolean;
    trend_score?: {
      overall_score: number;
      search_volume_score: number;
      trend_momentum: number;
      market_timing: string;
      confidence_level: number;
      data_quality: string;
    };
    opportunity_assessment?: {
      business_potential: string;
      recommended_solution_types: string[];
      market_entry_complexity: string;
      estimated_tam_range: string;
      competitive_landscape: string;
    };
  };
  processing_timestamp: string;
}

interface BookDetailData {
  id: string;
  title: string;
  author: string;
  problemCount: number;
  evaluationCount: number;
  problems: Problem[];
  evaluations: TrendEvaluation[];
}

export default function BookDetail() {
  const { bookId } = useParams<{ bookId: string }>();
  const navigate = useNavigate();
  const [book, setBook] = useState<BookDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (bookId) {
      loadBookDetail(bookId);
    }
  }, [bookId]);

  const loadBookDetail = async (id: string) => {
    try {
      setLoading(true);
      const response = await fetch(`/api/books/${id}/problems`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch book details');
      }
      
      const data = await response.json();
      
      if (data.success) {
        setBook({
          id: data.book.id,
          title: data.book.title,
          author: data.book.author,
          problemCount: data.problemCount,
          evaluationCount: data.evaluationCount,
          problems: data.problems,
          evaluations: data.evaluations
        });
      } else {
        throw new Error(data.message || 'Failed to load book details');
      }
    } catch (err) {
      console.error('Failed to load book details:', err);
      setError(err instanceof Error ? err.message : 'Failed to load book details');
    } finally {
      setLoading(false);
    }
  };

  const getEvaluationForProblem = (problemId: string) => {
    return book?.evaluations.find(evaluation => evaluation.problem_id === problemId);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#34a853';
    if (score >= 60) return '#fbbc04';
    if (score >= 40) return '#ff9800';
    return '#ea4335';
  };

  const getScoreBadge = (score: number) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Poor';
  };

  if (error) {
    return (
      <div className="container">
        <div className="card text-center py-12">
          <div style={{ fontSize: '4rem', marginBottom: '16px' }}>⚠️</div>
          <h2>Failed to Load Book Details</h2>
          <p className="text-secondary mb-6">{error}</p>
          <button className="btn-primary" onClick={() => navigate('/')}>
            Back to Books
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container">
        <div className="card text-center py-12">
          <div className="spinner" style={{ width: '2rem', height: '2rem', margin: '0 auto 16px' }} />
          <p className="text-secondary">Loading book details...</p>
        </div>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="container">
        <div className="card text-center py-12">
          <div style={{ fontSize: '4rem', marginBottom: '16px' }}>📚</div>
          <h2>Book Not Found</h2>
          <p className="text-secondary mb-6">The requested book could not be found.</p>
          <button className="btn-primary" onClick={() => navigate('/')}>
            Back to Books
          </button>
        </div>
      </div>
    );
  }

  const completionPercentage = book.problemCount > 0 
    ? Math.round((book.evaluationCount / book.problemCount) * 100)
    : 0;

  return (
    <div className="container">
      {/* Navigation */}
      <div className="mb-6">
        <Link 
          to="/" 
          style={{ 
            color: '#1a73e8', 
            textDecoration: 'none',
            fontSize: '14px',
            display: 'flex',
            alignItems: 'center',
            marginBottom: '16px'
          }}
        >
          ← Back to Books
        </Link>
      </div>

      {/* Book Header */}
      <div className="card mb-6" style={{ padding: '32px' }}>
        <div className="flex justify-between items-start">
          <div>
            <h1 style={{ color: '#202124', marginBottom: '8px', fontSize: '2rem' }}>
              📖 {book.title}
            </h1>
            <p className="text-secondary" style={{ fontSize: '18px', marginBottom: '24px' }}>
              by {book.author}
            </p>
            
            <div className="flex items-center space-x-6" style={{ fontSize: '14px' }}>
              <div>
                <strong>{book.problemCount}</strong>
                <span className="text-secondary" style={{ marginLeft: '4px' }}>
                  problem{book.problemCount !== 1 ? 's' : ''}
                </span>
              </div>
              <div style={{ color: '#34a853' }}>
                <strong>{book.evaluationCount}</strong>
                <span style={{ marginLeft: '4px' }}>evaluated</span>
              </div>
              <div style={{ color: '#fbbc04' }}>
                <strong>{book.problemCount - book.evaluationCount}</strong>
                <span style={{ marginLeft: '4px' }}>pending</span>
              </div>
              {(() => {
                const totalCost = book.evaluations.reduce((sum, evaluation) => {
                  const cost = (evaluation.evaluation_result as any)?.processing_metadata?.cost_breakdown?.total_cost;
                  return sum + (cost || 0);
                }, 0);
                return totalCost > 0 ? (
                  <div style={{ color: '#ea4335' }}>
                    <strong>${totalCost.toFixed(6)}</strong>
                    <span style={{ marginLeft: '4px' }}>total cost</span>
                  </div>
                ) : null;
              })()}
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ marginBottom: '8px', fontSize: '14px', color: '#5f6368' }}>
              Evaluation Progress
            </div>
            <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#1a73e8' }}>
              {completionPercentage}%
            </div>
            <div style={{ 
              width: '120px', 
              backgroundColor: '#f1f3f4', 
              borderRadius: '4px', 
              height: '8px',
              overflow: 'hidden',
              marginTop: '8px'
            }}>
              <div 
                style={{ 
                  backgroundColor: '#1a73e8', 
                  height: '8px', 
                  borderRadius: '4px',
                  width: `${completionPercentage}%`,
                  transition: 'width 0.3s'
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Problems List */}
      <div className="grid grid-cols-1">
        {book.problems.map((problem) => {
          const evaluation = getEvaluationForProblem(problem.id);
          const hasEvaluation = evaluation && !evaluation.evaluation_result.failed;
          const trendScore = hasEvaluation ? evaluation.evaluation_result.trend_score : null;
          const opportunityAssessment = hasEvaluation ? evaluation.evaluation_result.opportunity_assessment : null;

          return (
            <div key={problem.id} className="card mb-4" style={{ padding: '24px' }}>
              <div className="flex justify-between items-start">
                <div style={{ flex: 1, marginRight: '24px' }}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <span style={{ 
                        fontSize: '14px',
                        fontWeight: 'bold',
                        color: '#5f6368',
                        backgroundColor: '#f1f3f4',
                        padding: '4px 8px',
                        borderRadius: '4px'
                      }}>
                        Severity {problem.severity}/5
                      </span>
                      {hasEvaluation && trendScore && (
                        <span style={{
                          fontSize: '14px',
                          fontWeight: 'bold',
                          color: '#fff',
                          backgroundColor: getScoreColor(trendScore.overall_score),
                          padding: '4px 8px',
                          borderRadius: '4px'
                        }}>
                          {getScoreBadge(trendScore.overall_score)} ({trendScore.overall_score}/100)
                        </span>
                      )}
                      {evaluation?.evaluation_result.failed && (
                        <span style={{
                          fontSize: '14px',
                          fontWeight: 'bold',
                          color: '#fff',
                          backgroundColor: '#ea4335',
                          padding: '4px 8px',
                          borderRadius: '4px'
                        }}>
                          Evaluation Failed
                        </span>
                      )}
                      {!evaluation && (
                        <span style={{
                          fontSize: '14px',
                          fontWeight: 'bold',
                          color: '#5f6368',
                          backgroundColor: '#f1f3f4',
                          padding: '4px 8px',
                          borderRadius: '4px'
                        }}>
                          Pending Evaluation
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 style={{ color: '#202124', marginBottom: '16px', fontSize: '18px' }}>
                    {problem.description}
                  </h3>

                  {hasEvaluation && trendScore && (
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <div style={{ fontSize: '12px', color: '#5f6368', marginBottom: '4px' }}>
                          Search Volume Score
                        </div>
                        <div style={{ fontWeight: 'bold', color: '#202124' }}>
                          {trendScore.search_volume_score}/100
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: '#5f6368', marginBottom: '4px' }}>
                          Market Timing
                        </div>
                        <div style={{ fontWeight: 'bold', color: '#202124', textTransform: 'capitalize' }}>
                          {trendScore.market_timing}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: '#5f6368', marginBottom: '4px' }}>
                          Trend Momentum
                        </div>
                        <div style={{ fontWeight: 'bold', color: trendScore.trend_momentum > 0 ? '#34a853' : '#ea4335' }}>
                          {trendScore.trend_momentum > 0 ? '+' : ''}{trendScore.trend_momentum}%
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: '#5f6368', marginBottom: '4px' }}>
                          Data Quality
                        </div>
                        <div style={{ fontWeight: 'bold', color: '#202124', textTransform: 'capitalize' }}>
                          {trendScore.data_quality}
                        </div>
                      </div>
                    </div>
                  )}

                  {hasEvaluation && opportunityAssessment && (
                    <div style={{ marginBottom: '16px' }}>
                      <div className="flex items-center space-x-4 mb-2">
                        <span style={{
                          fontSize: '12px',
                          fontWeight: 'bold',
                          color: '#fff',
                          backgroundColor: opportunityAssessment.business_potential === 'high' ? '#34a853' : 
                                          opportunityAssessment.business_potential === 'medium' ? '#fbbc04' : '#ea4335',
                          padding: '2px 6px',
                          borderRadius: '3px',
                          textTransform: 'uppercase'
                        }}>
                          {opportunityAssessment.business_potential} Potential
                        </span>
                        <span style={{
                          fontSize: '12px',
                          color: '#5f6368'
                        }}>
                          {opportunityAssessment.market_entry_complexity} complexity
                        </span>
                      </div>
                      <div style={{ fontSize: '14px', color: '#5f6368' }}>
                        TAM: {opportunityAssessment.estimated_tam_range}
                      </div>
                    </div>
                  )}

                  <div style={{ marginBottom: '16px' }}>
                    <div style={{ fontSize: '12px', color: '#5f6368', marginBottom: '4px' }}>
                      Context Snippet
                    </div>
                    <div style={{ 
                      fontSize: '14px', 
                      color: '#202124',
                      fontStyle: 'italic',
                      backgroundColor: '#f8f9fa',
                      padding: '12px',
                      borderRadius: '4px',
                      borderLeft: '3px solid #1a73e8'
                    }}>
                      "{problem.context_snippet}"
                    </div>
                  </div>

                  <div className="flex items-center space-x-4">
                    <div>
                      <span style={{ fontSize: '12px', color: '#5f6368' }}>Keywords: </span>
                      <span style={{ fontSize: '12px', color: '#202124' }}>
                        {problem.potential_keywords.join(', ')}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <Link
                    to={`/problems/${problem.id}`}
                    className="btn-primary"
                    style={{ whiteSpace: 'nowrap' }}
                  >
                    View Analysis →
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {book.problems.length === 0 && (
        <div className="card text-center py-12">
          <div style={{ fontSize: '4rem', marginBottom: '16px' }}>🔍</div>
          <h2>No Problems Found</h2>
          <p className="text-secondary">
            No business problems have been extracted from this book yet.
          </p>
        </div>
      )}
    </div>
  );
}