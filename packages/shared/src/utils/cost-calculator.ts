import { TokenUsage, CostBreakdown, PhaseCostSummary } from '../types/config';

/**
 * Gemini API Token Cost Calculator
 * Tracks token usage and calculates costs for problem-finder and trend-evaluator phases
 */
export class GeminiCostCalculator {
  // Current Gemini API Pricing (2025)
  private static readonly PRICING = {
    'gemini-1.5-flash': {
      input: 0.075 / 1_000_000,  // $0.075 per 1M input tokens
      output: 0.30 / 1_000_000   // $0.30 per 1M output tokens  
    },
    'gemini-2.5-flash': {
      input: 0.075 / 1_000_000,  // $0.075 per 1M input tokens
      output: 0.30 / 1_000_000   // $0.30 per 1M output tokens  
    },
    'gemini-2.5-pro': {
      input: 1.25 / 1_000_000,   // $1.25 per 1M input tokens (≤200K prompts)
      output: 10.00 / 1_000_000  // $10.00 per 1M output tokens
    }
  } as const;

  /**
   * Calculate cost breakdown for token usage
   */
  static calculateCost(usage: TokenUsage): CostBreakdown {
    const pricing = this.PRICING[usage.model];
    const input_cost = usage.input_tokens * pricing.input;
    const output_cost = usage.output_tokens * pricing.output;
    
    return {
      input_cost,
      output_cost,
      total_cost: input_cost + output_cost,
      currency: 'USD',
      token_usage: usage
    };
  }

  /**
   * Aggregate multiple token usages into phase summary
   */
  static aggregatePhaseCosts(
    usages: TokenUsage[], 
    phase: 'problem-finder' | 'trend-evaluator',
    operations: number
  ): PhaseCostSummary {
    const total_tokens = usages.reduce((sum, usage) => 
      sum + usage.input_tokens + usage.output_tokens, 0);
    
    const total_cost = usages
      .map(usage => this.calculateCost(usage))
      .reduce((sum, cost) => sum + cost.total_cost, 0);

    return {
      phase,
      total_cost,
      total_tokens,
      api_calls: usages.length,
      operations
    };
  }

  /**
   * Format cost for display (e.g., "$0.0023")
   */
  static formatCost(amount: number): string {
    if (amount < 0.001) {
      return `$${(amount * 1000).toFixed(4)}‰`; // Show in per-mille for very small amounts
    }
    return `$${amount.toFixed(4)}`;
  }

  /**
   * Generate human-readable cost summary
   */
  static generateCostSummary(operation: string, breakdown: CostBreakdown): string {
    const inputFormatted = this.formatCost(breakdown.input_cost);
    const outputFormatted = this.formatCost(breakdown.output_cost);
    const totalFormatted = this.formatCost(breakdown.total_cost);
    
    return `${operation} cost: ${totalFormatted} (${inputFormatted} input + ${outputFormatted} output) | ${breakdown.token_usage.input_tokens + breakdown.token_usage.output_tokens} tokens | ${breakdown.token_usage.model}`;
  }

  /**
   * Estimate cost for projected usage
   */
  static estimateCost(
    inputTokens: number,
    outputTokens: number,
    model: TokenUsage['model']
  ): number {
    const pricing = this.PRICING[model];
    return (inputTokens * pricing.input) + (outputTokens * pricing.output);
  }

  /**
   * Get pricing information for a model
   */
  static getModelPricing(model: TokenUsage['model']): {
    input_per_million: number;
    output_per_million: number;
  } {
    const pricing = this.PRICING[model];
    return {
      input_per_million: pricing.input * 1_000_000,
      output_per_million: pricing.output * 1_000_000
    };
  }

  /**
   * Compare costs between different models
   */
  static compareModelCosts(
    inputTokens: number,
    outputTokens: number
  ): Record<TokenUsage['model'], number> {
    const models: TokenUsage['model'][] = ['gemini-1.5-flash', 'gemini-2.5-flash', 'gemini-2.5-pro'];
    
    return models.reduce((comparison, model) => {
      comparison[model] = this.estimateCost(inputTokens, outputTokens, model);
      return comparison;
    }, {} as Record<TokenUsage['model'], number>);
  }

  /**
   * Create token usage object
   */
  static createTokenUsage(
    inputTokens: number,
    outputTokens: number,
    model: TokenUsage['model'],
    operationId: string
  ): TokenUsage {
    return {
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      model,
      timestamp: new Date().toISOString(),
      operation_id: operationId
    };
  }

  /**
   * Aggregate multiple token usages
   */
  static aggregateTokenUsage(usages: TokenUsage[]): TokenUsage {
    if (usages.length === 0) {
      return {
        input_tokens: 0,
        output_tokens: 0,
        model: 'gemini-2.5-flash',
        timestamp: new Date().toISOString(),
        operation_id: 'aggregate'
      };
    }

    const totalInput = usages.reduce((sum, usage) => sum + usage.input_tokens, 0);
    const totalOutput = usages.reduce((sum, usage) => sum + usage.output_tokens, 0);
    
    return {
      input_tokens: totalInput,
      output_tokens: totalOutput,
      model: usages[0].model, // Use the first model as representative
      timestamp: new Date().toISOString(),
      operation_id: 'aggregated'
    };
  }
}