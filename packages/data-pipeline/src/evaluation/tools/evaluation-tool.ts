import { TrendScore, OpportunityAssessment, TrendEvaluation } from '@idea-extraction/shared';

/**
 * Evaluation Tool
 * Handles final evaluation assembly and opportunity assessment
 * Extracted from react-engine.ts for better modularity and testability
 */
export class EvaluationTool {
  
  /**
   * Complete the final evaluation with trend score and opportunity assessment
   * @param trendScore - Calculated trend score
   * @param opportunityAssessment - Business opportunity assessment
   * @param reasoning - Evaluation reasoning
   * @returns Promise<TrendEvaluation> - Final evaluation result
   */
  async finishEvaluation(
    trendScore: TrendScore, 
    opportunityAssessment: OpportunityAssessment, 
    reasoning: string
  ): Promise<TrendEvaluation> {
    console.log(`✅ Tool: finish_evaluation (${trendScore.overall_score}/100 score)`);
    
    // Return success indicator - the actual TrendEvaluation is built in generateFinalResult()
    return {
      evaluation_completed: true,
      reasoning
    } as any;
  }

  /**
   * Generate mock opportunity assessment based on trend score
   * @param trendScore - Calculated trend score
   * @returns OpportunityAssessment - Generated opportunity assessment
   */
  generateOpportunityAssessment(trendScore?: TrendScore): OpportunityAssessment {
    const score = trendScore?.overall_score || 50;
    
    return {
      business_potential: score > 80 ? 'exceptional' : score > 60 ? 'high' : score > 40 ? 'medium' : 'low',
      recommended_solution_types: ['saas_tool', 'mobile_app'],
      market_entry_complexity: score > 70 ? 'moderate' : 'simple',
      estimated_tam_range: score > 80 ? '$10M-100M' : '$1M-10M',
      key_success_factors: ['User experience', 'Market timing', 'Feature differentiation'],
      potential_challenges: ['Market competition', 'User adoption', 'Technical complexity'],
      competitive_landscape: 'moderate'
    };
  }

  /**
   * Validate that evaluation can be completed
   * @param trendScore - Trend score to validate
   * @param opportunityAssessment - Opportunity assessment to validate
   * @returns boolean - True if evaluation can be completed
   */
  canCompleteEvaluation(trendScore?: TrendScore, opportunityAssessment?: OpportunityAssessment): boolean {
    return trendScore !== undefined && opportunityAssessment !== undefined;
  }

  /**
   * Format evaluation completion message
   * @param opportunityAssessment - The opportunity assessment
   * @param trendScore - The trend score
   * @returns string - Formatted completion message
   */
  formatCompletionMessage(opportunityAssessment: OpportunityAssessment, trendScore: TrendScore): string {
    return `Evaluation completed successfully. Business potential: ${opportunityAssessment.business_potential}, Overall score: ${trendScore.overall_score}/100`;
  }

  /**
   * Format evaluation completion message with warnings
   * @param opportunityAssessment - The opportunity assessment
   * @returns string - Formatted completion message with warnings
   */
  formatCompletionMessageWithWarnings(opportunityAssessment: OpportunityAssessment): string {
    return `Evaluation completed with warnings. Business potential: ${opportunityAssessment.business_potential}`;
  }
}

// Export singleton instance for easy use
export const evaluationTool = new EvaluationTool();