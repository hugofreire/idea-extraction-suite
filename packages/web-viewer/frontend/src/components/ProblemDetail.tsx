import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import TrendChart from './TrendChart';
import JSONViewer from './JSONViewer';
import ConversationLog from './ConversationLog';

interface SearchDataPoint {
  month: string;
  searches: number;
}

interface ConversationEntry {
  role: 'user' | 'assistant' | 'tool';
  content: string;
  timestamp: string;
}

interface TrendScore {
  overall_score: number;
  search_volume_score: number;
  trend_momentum: number;
  market_timing: 'growth' | 'mature' | 'declining' | 'emerging';
  search_data: SearchDataPoint[];
  confidence_level: number;
  data_quality: 'excellent' | 'good' | 'fair' | 'poor';
}

interface OpportunityAssessment {
  business_potential: 'high' | 'medium' | 'low';
  recommended_solution_types: string[];
  market_entry_complexity: 'simple' | 'moderate' | 'complex';
  estimated_tam_range: string;
  key_success_factors: string[];
  potential_challenges: string[];
  competitive_landscape: 'low' | 'moderate' | 'high';
}

interface SearchStrategy {
  keywords: string[];
  rationale: string;
  expected_search_intent: string;
  priority: number;
}

interface EvaluationResult {
  error?: string;
  failed?: boolean;
  timestamp?: string;
  problem_id?: string;
  search_strategies?: SearchStrategy[];
  trend_score?: TrendScore;
  opportunity_assessment?: OpportunityAssessment;
  evaluation_timestamp?: string;
  conversation_log?: ConversationEntry[];
  processing_metadata?: {
    model: string;
    total_iterations: number;
    total_api_calls: number;
    processing_time_ms: number;
    success: boolean;
    cost_breakdown?: {
      input_cost: number;
      output_cost: number;
      total_cost: number;
      currency: 'USD';
      token_usage: {
        input_tokens: number;
        output_tokens: number;
        model: 'gemini-2.5-pro';
        timestamp: string;
        operation_id: string;
      };
    };
  };
}

interface Problem {
  id: string;
  description: string;
  severity: number;
  frequency_indicators: string[];
  context_snippet: string;
  potential_keywords: string[];
}

interface ProblemDetailResponse {
  success: boolean;
  problem: Problem;
  book: {
    id: string;
    title: string;
    author: string;
  };
  evaluation: {
    status: 'pending' | 'completed' | 'failed';
    hasError: boolean;
    errorMessage: string | null;
    trendScore: TrendScore | null;
    opportunityAssessment: OpportunityAssessment | null;
    conversationLog: ConversationEntry[] | null;
    rawEvaluation: {
      problem_id: string;
      problem_description: string;
      evaluation_result: EvaluationResult;
      processing_timestamp: string;
    } | null;
    timestamp: string | null;
  };
}

export default function ProblemDetail() {
  const { problemId } = useParams<{ problemId: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<ProblemDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (problemId) {
      loadProblemDetail(problemId);
    }
  }, [problemId]);

  const loadProblemDetail = async (id: string) => {
    try {
      setLoading(true);
      const response = await fetch(`/api/problems/${id}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch problem details');
      }
      
      const responseData = await response.json();
      
      if (responseData.success) {
        setData(responseData);
      } else {
        throw new Error(responseData.error || 'Failed to load problem details');
      }
    } catch (err) {
      console.error('Failed to load problem details:', err);
      setError(err instanceof Error ? err.message : 'Failed to load problem details');
    } finally {
      setLoading(false);
    }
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return '✅';
      case 'failed': return '❌';
      case 'pending': return '⏳';
      default: return '❓';
    }
  };

  if (error) {
    return (
      <div className="container">
        <div className="card text-center py-12">
          <div style={{ fontSize: '4rem', marginBottom: '16px' }}>⚠️</div>
          <h2>Failed to Load Problem Details</h2>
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
          <p className="text-secondary">Loading problem analysis...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container">
        <div className="card text-center py-12">
          <div style={{ fontSize: '4rem', marginBottom: '16px' }}>🔍</div>
          <h2>Problem Not Found</h2>
          <p className="text-secondary mb-6">The requested problem could not be found.</p>
          <button className="btn-primary" onClick={() => navigate('/')}>
            Back to Books
          </button>
        </div>
      </div>
    );
  }

  const { problem, book, evaluation } = data;

  return (
    <div className="container">
      {/* Navigation */}
      <div className="mb-6">
        <div className="flex items-center space-x-2" style={{ fontSize: '14px', marginBottom: '16px' }}>
          <Link 
            to="/" 
            style={{ color: '#1a73e8', textDecoration: 'none' }}
          >
            📚 Books
          </Link>
          <span style={{ color: '#5f6368' }}>›</span>
          <Link 
            to={`/books/${book.id}`} 
            style={{ color: '#1a73e8', textDecoration: 'none' }}
          >
            {book.title}
          </Link>
          <span style={{ color: '#5f6368' }}>›</span>
          <span style={{ color: '#5f6368' }}>Problem Analysis</span>
        </div>
      </div>

      {/* Problem Header */}
      <div className="card mb-6" style={{ padding: '32px' }}>
        <div className="flex items-start justify-between">
          <div style={{ flex: 1 }}>
            <div className="flex items-center space-x-4 mb-4">
              <span style={{
                fontSize: '14px',
                fontWeight: 'bold',
                color: '#5f6368',
                backgroundColor: '#f1f3f4',
                padding: '6px 12px',
                borderRadius: '6px'
              }}>
                Severity {problem.severity}/5
              </span>
              <span style={{
                fontSize: '14px',
                fontWeight: 'bold',
                color: evaluation.status === 'completed' ? '#34a853' : 
                      evaluation.status === 'failed' ? '#ea4335' : '#fbbc04',
                backgroundColor: '#f1f3f4',
                padding: '6px 12px',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}>
                {getStatusIcon(evaluation.status)} {evaluation.status.toUpperCase()}
              </span>
              {evaluation.trendScore && (
                <span style={{
                  fontSize: '14px',
                  fontWeight: 'bold',
                  color: '#fff',
                  backgroundColor: getScoreColor(evaluation.trendScore.overall_score),
                  padding: '6px 12px',
                  borderRadius: '6px'
                }}>
                  {getScoreBadge(evaluation.trendScore.overall_score)} Score
                </span>
              )}
            </div>

            <h1 style={{ 
              color: '#202124', 
              fontSize: '24px', 
              marginBottom: '16px',
              lineHeight: '1.3'
            }}>
              {problem.description}
            </h1>
            
            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '14px', color: '#5f6368', marginBottom: '8px' }}>
                From "{book.title}" by {book.author}
              </div>
              
              <div style={{
                fontSize: '14px',
                color: '#202124',
                backgroundColor: '#f8f9fa',
                padding: '16px',
                borderRadius: '8px',
                borderLeft: '4px solid #1a73e8',
                fontStyle: 'italic'
              }}>
                "{problem.context_snippet}"
              </div>
            </div>

            <div style={{ fontSize: '14px' }}>
              <span style={{ color: '#5f6368' }}>Keywords: </span>
              <span style={{ color: '#202124' }}>
                {problem.potential_keywords.join(', ')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Error State */}
      {evaluation.status === 'failed' && (
        <div className="card mb-6" style={{ padding: '24px', backgroundColor: '#fef7f0', borderLeft: '4px solid #ea4335' }}>
          <h3 style={{ color: '#ea4335', marginBottom: '8px' }}>
            ❌ Evaluation Failed
          </h3>
          <p style={{ color: '#5f6368', marginBottom: '0' }}>
            {evaluation.errorMessage || 'The trend evaluation could not be completed.'}
          </p>
        </div>
      )}

      {/* Pending State */}
      {evaluation.status === 'pending' && (
        <div className="card mb-6" style={{ padding: '24px', backgroundColor: '#fffbf0', borderLeft: '4px solid #fbbc04' }}>
          <h3 style={{ color: '#fbbc04', marginBottom: '8px' }}>
            ⏳ Evaluation Pending
          </h3>
          <p style={{ color: '#5f6368', marginBottom: '0' }}>
            This problem is queued for trend analysis and market evaluation.
          </p>
        </div>
      )}

      {/* Trend Analysis Results */}
      {evaluation.status === 'completed' && evaluation.trendScore && (
        <>
          {/* Key Metrics */}
          <div className="card mb-6" style={{ padding: '24px' }}>
            <h2 style={{ color: '#202124', marginBottom: '20px', fontSize: '20px' }}>
              📊 Trend Analysis Results
            </h2>
            
            <div className="grid grid-cols-5 gap-6">
              <div style={{ textAlign: 'center' }}>
                <div style={{ 
                  fontSize: '32px', 
                  fontWeight: 'bold', 
                  color: getScoreColor(evaluation.trendScore.overall_score),
                  marginBottom: '8px'
                }}>
                  {evaluation.trendScore.overall_score}
                </div>
                <div style={{ fontSize: '14px', color: '#5f6368' }}>
                  Overall Score
                </div>
                <div style={{ 
                  fontSize: '12px', 
                  color: getScoreColor(evaluation.trendScore.overall_score),
                  fontWeight: 'bold',
                  marginTop: '4px'
                }}>
                  {getScoreBadge(evaluation.trendScore.overall_score)}
                </div>
              </div>
              
              <div style={{ textAlign: 'center' }}>
                <div style={{ 
                  fontSize: '32px', 
                  fontWeight: 'bold', 
                  color: '#1a73e8',
                  marginBottom: '8px'
                }}>
                  {evaluation.trendScore.search_volume_score}
                </div>
                <div style={{ fontSize: '14px', color: '#5f6368' }}>
                  Search Volume
                </div>
              </div>
              
              <div style={{ textAlign: 'center' }}>
                <div style={{ 
                  fontSize: '32px', 
                  fontWeight: 'bold', 
                  color: evaluation.trendScore.trend_momentum > 0 ? '#34a853' : '#ea4335',
                  marginBottom: '8px'
                }}>
                  {evaluation.trendScore.trend_momentum > 0 ? '+' : ''}{evaluation.trendScore.trend_momentum}%
                </div>
                <div style={{ fontSize: '14px', color: '#5f6368' }}>
                  Trend Momentum
                </div>
              </div>
              
              <div style={{ textAlign: 'center' }}>
                <div style={{ 
                  fontSize: '18px', 
                  fontWeight: 'bold', 
                  color: '#202124',
                  marginBottom: '8px',
                  textTransform: 'capitalize'
                }}>
                  {evaluation.trendScore.market_timing}
                </div>
                <div style={{ fontSize: '14px', color: '#5f6368' }}>
                  Market Timing
                </div>
                <div style={{ 
                  fontSize: '12px', 
                  color: '#5f6368',
                  marginTop: '4px',
                  textTransform: 'capitalize'
                }}>
                  {evaluation.trendScore.data_quality} quality
                </div>
              </div>
              
              {(() => {
                const cost = evaluation.rawEvaluation?.evaluation_result?.processing_metadata?.cost_breakdown?.total_cost;
                const tokens = evaluation.rawEvaluation?.evaluation_result?.processing_metadata?.cost_breakdown?.token_usage;
                const totalTokens = tokens ? tokens.input_tokens + tokens.output_tokens : 0;
                
                return cost ? (
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ 
                      fontSize: '16px', 
                      fontWeight: 'bold', 
                      color: '#ea4335',
                      marginBottom: '8px'
                    }}>
                      ${cost.toFixed(6)}
                    </div>
                    <div style={{ fontSize: '14px', color: '#5f6368' }}>
                      Evaluation Cost
                    </div>
                    <div style={{ 
                      fontSize: '12px', 
                      color: '#5f6368',
                      marginTop: '4px'
                    }}>
                      {totalTokens.toLocaleString()} tokens
                    </div>
                  </div>
                ) : null;
              })()}
            </div>
          </div>

          {/* Search Trend Chart */}
          {evaluation.trendScore.search_data && evaluation.trendScore.search_data.length > 0 && (
            <TrendChart 
              searchData={evaluation.trendScore.search_data}
              title="Search Volume Trends"
              className="mb-6"
            />
          )}

          {/* Opportunity Assessment */}
          {evaluation.opportunityAssessment && (
            <div className="card mb-6" style={{ padding: '24px' }}>
              <h2 style={{ color: '#202124', marginBottom: '20px', fontSize: '20px' }}>
                💼 Business Opportunity Assessment
              </h2>
              
              <div className="grid grid-cols-2 gap-6 mb-6">
                <div>
                  <div style={{ fontSize: '14px', color: '#5f6368', marginBottom: '8px' }}>
                    Business Potential
                  </div>
                  <span style={{
                    fontSize: '16px',
                    fontWeight: 'bold',
                    color: '#fff',
                    backgroundColor: evaluation.opportunityAssessment.business_potential === 'high' ? '#34a853' : 
                                    evaluation.opportunityAssessment.business_potential === 'medium' ? '#fbbc04' : '#ea4335',
                    padding: '6px 12px',
                    borderRadius: '6px',
                    textTransform: 'uppercase'
                  }}>
                    {evaluation.opportunityAssessment.business_potential}
                  </span>
                </div>
                
                <div>
                  <div style={{ fontSize: '14px', color: '#5f6368', marginBottom: '8px' }}>
                    Market Entry Complexity
                  </div>
                  <div style={{ 
                    fontSize: '16px', 
                    fontWeight: 'bold', 
                    color: '#202124',
                    textTransform: 'capitalize'
                  }}>
                    {evaluation.opportunityAssessment.market_entry_complexity}
                  </div>
                </div>
                
                <div>
                  <div style={{ fontSize: '14px', color: '#5f6368', marginBottom: '8px' }}>
                    Total Addressable Market
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#202124' }}>
                    {evaluation.opportunityAssessment.estimated_tam_range}
                  </div>
                </div>
                
                <div>
                  <div style={{ fontSize: '14px', color: '#5f6368', marginBottom: '8px' }}>
                    Competitive Landscape
                  </div>
                  <div style={{ 
                    fontSize: '16px', 
                    fontWeight: 'bold', 
                    color: '#202124',
                    textTransform: 'capitalize'
                  }}>
                    {evaluation.opportunityAssessment.competitive_landscape} competition
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <div style={{ fontSize: '14px', color: '#5f6368', marginBottom: '8px' }}>
                    Recommended Solution Types
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {evaluation.opportunityAssessment.recommended_solution_types.map((solution, index) => (
                      <span key={index} style={{
                        fontSize: '12px',
                        backgroundColor: '#e8f0fe',
                        color: '#1a73e8',
                        padding: '4px 8px',
                        borderRadius: '12px'
                      }}>
                        {solution}
                      </span>
                    ))}
                  </div>
                </div>
                
                <div>
                  <div style={{ fontSize: '14px', color: '#5f6368', marginBottom: '8px' }}>
                    Key Success Factors
                  </div>
                  <ul style={{ margin: '0', paddingLeft: '20px', color: '#202124' }}>
                    {evaluation.opportunityAssessment.key_success_factors.map((factor, index) => (
                      <li key={index} style={{ marginBottom: '4px', fontSize: '14px' }}>
                        {factor}
                      </li>
                    ))}
                  </ul>
                </div>
                
                <div>
                  <div style={{ fontSize: '14px', color: '#5f6368', marginBottom: '8px' }}>
                    Potential Challenges
                  </div>
                  <ul style={{ margin: '0', paddingLeft: '20px', color: '#202124' }}>
                    {evaluation.opportunityAssessment.potential_challenges.map((challenge, index) => (
                      <li key={index} style={{ marginBottom: '4px', fontSize: '14px' }}>
                        {challenge}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Conversation Log */}
      {evaluation.conversationLog && evaluation.conversationLog.length > 0 && (
        <ConversationLog 
          messages={evaluation.conversationLog} 
          className="mb-6"
        />
      )}

      {/* Raw Data */}
      {evaluation.rawEvaluation && (
        <JSONViewer 
          data={evaluation.rawEvaluation}
          title="Raw Evaluation Data"
          className="mb-6"
          collapsible={true}
        />
      )}
    </div>
  );
}