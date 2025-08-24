// ============================================================================
// Core Data Types - Based on JSONL structure
// ============================================================================

// Cost tracking interfaces
export interface TokenUsage {
  input_tokens: number;
  output_tokens: number;
  model: 'gemini-1.5-flash' | 'gemini-2.5-pro';
  timestamp: string;
  operation_id: string;
}

export interface CostBreakdown {
  input_cost: number;
  output_cost: number;
  total_cost: number;
  currency: 'USD';
  token_usage: TokenUsage;
}

export interface BookRecord {
  id: string;
  title: string;
  author: string;
  transcription?: string; // Usually excluded from list views
  raw_problems: RawProblems;
  trend_evaluations: TrendEvaluation[];
}

export interface RawProblems {
  book_id: string;
  extraction_timestamp: string;
  problems: Problem[];
  processing_metadata: ProcessingMetadata;
}

export interface Problem {
  id: string;
  description: string;
  severity: number; // 1-5 scale
  frequency_indicators: string[];
  context_snippet: string;
  potential_keywords: string[];
}

export interface ProcessingMetadata {
  model: string;
  extraction_confidence: number;
  total_problems_found: number;
  chunk_size: number;
  total_chunks_processed: number;
  deduplication_count: number;
  embedding_cache_hits: number;
  embedding_cache_misses: number;
  cost_breakdown?: CostBreakdown;
}

// ============================================================================
// Trend Evaluation Types
// ============================================================================

export interface TrendEvaluation {
  problem_id: string;
  problem_description: string;
  evaluation_result: EvaluationResult;
  processing_timestamp: string;
}

export interface EvaluationResult {
  // Failed evaluation case
  error?: string;
  failed?: boolean;
  timestamp?: string;
  
  // Successful evaluation case
  problem_id?: string;
  search_strategies?: SearchStrategy[];
  trend_score?: TrendScore;
  opportunity_assessment?: OpportunityAssessment;
  evaluation_timestamp?: string;
  conversation_log?: ConversationEntry[];
  processing_metadata?: EvaluationProcessingMetadata;
}

export interface SearchStrategy {
  keywords: string[];
  rationale: string;
  expected_search_intent: string;
  priority: number;
}

export interface TrendScore {
  overall_score: number; // 0-100
  search_volume_score: number; // 0-100
  trend_momentum: number; // percentage change
  market_timing: 'growth' | 'mature' | 'declining' | 'emerging';
  search_data: SearchDataPoint[];
  confidence_level: number; // 0-1
  data_quality: 'excellent' | 'good' | 'fair' | 'poor';
}

export interface SearchDataPoint {
  month: string; // YYYY-MM format
  searches: number;
}

export interface OpportunityAssessment {
  business_potential: 'high' | 'medium' | 'low';
  recommended_solution_types: string[];
  market_entry_complexity: 'simple' | 'moderate' | 'complex';
  estimated_tam_range: string;
  key_success_factors: string[];
  potential_challenges: string[];
  competitive_landscape: 'low' | 'moderate' | 'high';
}

export interface ConversationEntry {
  role: 'user' | 'assistant' | 'tool';
  content: string;
  timestamp: string;
}

export interface EvaluationProcessingMetadata {
  model: string;
  total_iterations: number;
  total_api_calls: number;
  processing_time_ms: number;
  success: boolean;
  cost_breakdown?: CostBreakdown;
}

// ============================================================================
// Frontend/API Types
// ============================================================================

export interface BookSummary {
  id: string;
  title: string;
  author: string;
  problemCount: number;
  evaluatedCount: number;
  pendingCount: number;
}

// Enhanced API response for problem evaluation
export interface ProblemEvaluationResponse {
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
    rawEvaluation: TrendEvaluation | null;
    timestamp: string | null;
  };
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface BooksResponse {
  success: boolean;
  count: number;
  books: BookSummary[];
}

export interface BookResponse {
  success: boolean;
  book: BookRecord;
}

export interface BookProblemsResponse {
  success: boolean;
  book: {
    id: string;
    title: string;
    author: string;
  };
  problemCount: number;
  evaluationCount: number;
  problems: Problem[];
  evaluations: TrendEvaluation[];
}

export interface StatsResponse {
  success: boolean;
  stats: {
    totalBooks: number;
    totalProblems: number;
    totalEvaluations: number;
    successfulEvaluations: number;
    failedEvaluations: number;
    successRate: string;
  };
}

// ============================================================================
// UI State Types
// ============================================================================

export interface LoadingState {
  isLoading: boolean;
  error: string | null;
}

export interface SearchFilters {
  query: string;
  sortBy: 'title' | 'author' | 'problemCount' | 'evaluatedCount';
  sortOrder: 'asc' | 'desc';
}

// Chart data for trend visualization
export interface ChartData {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    borderColor: string;
    backgroundColor: string;
    tension: number;
  }[];
}

// ============================================================================
// Component Props Types
// ============================================================================

export interface BookListProps {
  searchFilters: SearchFilters;
  onSearchChange: (filters: SearchFilters) => void;
}

export interface BookDetailProps {
  bookId: string;
}

export interface ProblemDetailProps {
  problemId: string;
}

export interface TrendChartProps {
  searchData: SearchDataPoint[];
  title: string;
  className?: string;
}

export interface JSONViewerProps {
  data: any;
  title: string;
  className?: string;
  collapsible?: boolean;
  maxHeight?: string;
}

export interface ConversationLogProps {
  messages: ConversationEntry[];
  className?: string;
  maxHeight?: string;
}

// ============================================================================
// Utility Types
// ============================================================================

export type EvaluationStatus = 'pending' | 'completed' | 'failed';

export type ScoreColor = 'excellent' | 'good' | 'fair' | 'poor';

// Helper function type for getting score color
export type GetScoreColor = (score: number) => ScoreColor;

// Status indicator props
export interface StatusIndicatorProps {
  status: EvaluationStatus;
  className?: string;
}

// Score badge props
export interface ScoreBadgeProps {
  score: number;
  maxScore?: number;
  className?: string;
}

// Navigation types for React Router
export interface RouteParams {
  bookId?: string;
  problemId?: string;
}

// ============================================================================
// Error Types
// ============================================================================

export interface APIError {
  message: string;
  status?: number;
  code?: string;
}

export class BusinessIdeasError extends Error {
  public status?: number;
  public code?: string;

  constructor(message: string, status?: number, code?: string) {
    super(message);
    this.name = 'BusinessIdeasError';
    this.status = status;
    this.code = code;
  }
}