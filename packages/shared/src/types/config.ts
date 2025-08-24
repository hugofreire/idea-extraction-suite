import { z } from 'zod';
import { ReActIteration, ConversationLog, SearchStrategy, TrendScore, OpportunityAssessment } from './react';

/**
 * Configuration and system types
 * Used for API cost tracking, ReAct configuration, etc.
 */

/**
 * Token usage tracking for cost calculation
 */
export interface TokenUsage {
  input_tokens: number;
  output_tokens: number;
  model: 'gemini-1.5-flash' | 'gemini-2.5-flash' | 'gemini-2.5-pro';
  timestamp: string;
  operation_id: string;
}

/**
 * Cost breakdown for API calls
 */
export interface CostBreakdown {
  input_cost: number;
  output_cost: number;
  total_cost: number;
  currency: 'USD';
  token_usage: TokenUsage;
}

/**
 * Phase-specific cost summary
 */
export interface PhaseCostSummary {
  phase: 'problem-finder' | 'trend-evaluator';
  total_cost: number;
  total_tokens: number;
  api_calls: number;
  operations: number; // books processed or problems evaluated
}

/**
 * ReAct agent configuration
 */
export const ReActConfigSchema = z.object({
  max_iterations: z.number().min(1).max(10).default(3),
  geo_targets: z.array(z.string().regex(/^\d{4}$/)).default(['2840']), // US by default
  rate_limit_ms: z.number().min(0).default(2000), // 2 seconds between iterations
  enable_conversation_logging: z.boolean().default(true),
  enable_cost_tracking: z.boolean().default(true)
});

export type ReActConfig = z.infer<typeof ReActConfigSchema>;

export const DEFAULT_REACT_CONFIG: ReActConfig = {
  max_iterations: 3,
  geo_targets: ['2840'], // US
  rate_limit_ms: 2000,
  enable_conversation_logging: true,
  enable_cost_tracking: true
};

/**
 * Complete ReAct agent state
 */
export interface ReActAgentState {
  problem_id: string;
  problem_description: string;
  current_iteration: number;
  max_iterations: number;
  start_time: number;
  
  // Execution state
  is_completed: boolean;
  is_failed: boolean;
  last_error?: string;
  
  // Data collected during execution
  conversation_log: ConversationLog[];
  react_iterations: ReActIteration[];
  search_strategies: SearchStrategy[];
  collected_trend_data: Map<string, any>; // keyword -> GoogleTrendsResult[]
  trend_score?: TrendScore;
  opportunity_assessment?: OpportunityAssessment;
  
  // Tracking
  api_call_count: number;
}

/**
 * Complete trend evaluation result for a single problem
 * This gets stored in the JSONL trend_evaluation field
 */
export const TrendEvaluationSchema = z.object({
  problem_id: z.string().uuid(),
  search_strategies: z.array(z.object({
    keywords: z.array(z.string()),
    rationale: z.string(),
    expected_search_intent: z.string(),
    priority: z.number()
  })),
  trend_score: z.object({
    overall_score: z.number().min(0).max(100),
    search_volume_score: z.number().min(0).max(100),
    trend_momentum: z.number().min(-100).max(100),
    market_timing: z.enum(['early', 'growth', 'mature', 'declining']),
    confidence_level: z.number().min(0).max(1),
    data_quality: z.enum(['excellent', 'good', 'fair', 'poor'])
  }),
  opportunity_assessment: z.object({
    business_potential: z.enum(['low', 'medium', 'high', 'exceptional']),
    recommended_solution_types: z.array(z.string()),
    market_entry_complexity: z.enum(['simple', 'moderate', 'complex']),
    estimated_tam_range: z.string(),
    key_success_factors: z.array(z.string()),
    potential_challenges: z.array(z.string()),
    competitive_landscape: z.enum(['crowded', 'moderate', 'sparse', 'blue_ocean'])
  }),
  evaluation_timestamp: z.string().datetime(),
  conversation_log: z.array(z.object({
    role: z.enum(['user', 'assistant', 'tool']),
    content: z.string(),
    timestamp: z.string()
  })),
  processing_metadata: z.object({
    model: z.string(),
    total_iterations: z.number(),
    total_api_calls: z.number(),
    processing_time_ms: z.number(),
    success: z.boolean(),
    error_message: z.string().optional(),
    cost_breakdown: z.any().optional()
  })
});

export type ConfigTrendEvaluation = z.infer<typeof TrendEvaluationSchema>;

/**
 * Tool function definitions for ReAct system
 */
export interface ReActTools {
  keyword_trend: (keyword: string, geoTargets?: string[]) => Promise<any>;
  calculate_trend_score: (searchData: any[], problemContext: string) => Promise<TrendScore>;
  finish_evaluation: (trendScore: TrendScore, assessment: OpportunityAssessment, reasoning: string) => Promise<ConfigTrendEvaluation>;
}