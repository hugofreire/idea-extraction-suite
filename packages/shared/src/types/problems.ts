import { z } from 'zod';

/**
 * Problem and book-related types
 * Core data structures for the idea extraction pipeline
 */

/**
 * Single business problem extracted from book content (actual data structure)
 */
export interface Problem {
  id: string;
  description: string;
  severity: number;
  frequency_indicators: string[];
  context_snippet: string;
  potential_keywords: string[];
}

/**
 * Legacy Problem Schema (for validation if needed)
 */
export const ProblemSchema = z.object({
  id: z.string().uuid(),
  problem_statement: z.string().min(10).max(2000),
  problem_domain: z.string().min(2).max(100),
  affected_audience: z.string().min(5).max(500),
  pain_points: z.array(z.string().min(5).max(300)).min(1).max(10),
  current_solutions: z.array(z.string().min(5).max(300)).max(10),
  solution_gaps: z.array(z.string().min(5).max(300)).max(10),
  business_opportunity: z.string().min(10).max(1000),
  market_size_indicator: z.enum(['niche', 'medium', 'large', 'massive']),
  urgency_level: z.enum(['low', 'medium', 'high', 'critical']),
  technical_feasibility: z.enum(['simple', 'moderate', 'complex', 'research_needed']),
  confidence_score: z.number().min(0).max(1),
  extraction_reasoning: z.string().min(20).max(1000),
  source_book_id: z.string().uuid(),
  extraction_timestamp: z.string().datetime()
});

export type LegacyProblem = z.infer<typeof ProblemSchema>;

/**
 * Raw problems extraction result (intermediate format)
 */
export const RawProblemsSchema = z.object({
  book_id: z.string(),
  extraction_timestamp: z.string(),
  problems: z.array(ProblemSchema),
  processing_metadata: z.object({
    model: z.literal('gemini-2.5-flash'),
    extraction_confidence: z.number(),
    total_problems_found: z.number(),
    chunk_size: z.number(),
    total_chunks_processed: z.number(),
    deduplication_count: z.number(),
    embedding_cache_hits: z.number(),
    embedding_cache_misses: z.number(),
    cost_breakdown: z.object({
      input_cost: z.number(),
      output_cost: z.number(),
      total_cost: z.number(),
      currency: z.literal('USD'),
      token_usage: z.object({
        input_tokens: z.number(),
        output_tokens: z.number(),
        model: z.literal('gemini-2.5-flash'),
        timestamp: z.string(),
        operation_id: z.string()
      })
    })
  })
});

export type RawProblems = z.infer<typeof RawProblemsSchema>;

/**
 * Book transcription with extracted problems
 */
export const BookTranscriptionSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(300),
  author: z.string().min(1).max(200),
  content: z.string().min(100),
  content_type: z.enum(['full_text', 'summary', 'excerpt']),
  problems: z.array(ProblemSchema).max(50),
  processing_metadata: z.object({
    model: z.string(),
    extraction_timestamp: z.string().datetime(),
    processing_time_ms: z.number(),
    total_problems_found: z.number(),
    success: z.boolean(),
    error_message: z.string().optional(),
    cost_breakdown: z.any().optional()
  })
});

export type BookTranscription = z.infer<typeof BookTranscriptionSchema>;

/**
 * Book record for CSV import/processing
 */
export interface BookRecord {
  id: string;
  title: string;
  author: string;
  filename?: string;
  processed?: boolean;
  problems_extracted?: number;
  last_processed?: string;
  transcription?: string;
  raw_problems?: RawProblems;
  trend_evaluations?: TrendEvaluation[];
}

/**
 * Trend evaluation result for a problem
 */
export interface TrendEvaluation {
  problem_id: string;
  problem_description: string;
  evaluation_result: {
    problem_id: string;
    search_strategies: Array<{
      keywords: string[];
      rationale: string;
      expected_search_intent: string;
      priority: number;
    }>;
    trend_score: {
      overall_score: number;
      search_volume_score: number;
      trend_momentum: number;
      market_timing: string;
      search_data: Array<{
        month: string;
        searches: number;
      }>;
      confidence_level: number;
      data_quality: string;
    };
    opportunity_assessment: {
      business_potential: string;
      recommended_solution_types: string[];
      market_entry_complexity: string;
      estimated_tam_range: string;
      key_success_factors: string[];
      potential_challenges: string[];
      competitive_landscape: string;
    };
    evaluation_timestamp: string;
    conversation_log: Array<{
      role: string;
      content: string;
      timestamp: string;
    }>;
    processing_metadata: {
      model: string;
      total_iterations: number;
      total_api_calls: number;
      processing_time_ms: number;
      success: boolean;
      cost_breakdown: {
        input_cost: number;
        output_cost: number;
        total_cost: number;
        currency: string;
        token_usage: {
          input_tokens: number;
          output_tokens: number;
          model: string;
          timestamp: string;
          operation_id: string;
        };
      };
    };
  };
  processing_timestamp: string;
}