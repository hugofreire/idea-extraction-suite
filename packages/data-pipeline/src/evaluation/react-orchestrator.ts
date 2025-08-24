import { 
  ReActAgentState, 
  ReActIteration, 
  TrendEvaluation,
  ReActConfig, 
  DEFAULT_REACT_CONFIG,
  TrendScore,
  OpportunityAssessment,
  ReActIterationSchema,
  TrendEvaluationSchema
} from '@idea-extraction/shared';

// Import extracted tools
import { TrendResearchTool, trendResearchTool } from './tools/trend-research-tool';
import { ScoringTool, scoringTool } from './tools/scoring-tool';
import { EvaluationTool, evaluationTool } from './tools/evaluation-tool';

// Import extracted utilities
import { ActionDispatcher, actionDispatcher, ActionHandlers } from './utils/action-dispatcher';
import { ConversationLogger, conversationLogger } from './utils/conversation-logger';
import { RateLimiter, rateLimiter } from './utils/rate-limiter';

// Import external dependencies (injected)
import { geminiReasoning } from '../core/gemini-reasoning';
import { trendsAPI } from '../core/trends-api';
import { GeminiCostCalculator } from '@idea-extraction/shared';

/**
 * Dependency injection interface for React Orchestrator
 */
export interface ReactOrchestratorDependencies {
  reasoner?: typeof geminiReasoning;
  trendsClient?: typeof trendsAPI;
  logger?: typeof console;
  rateLimiter?: RateLimiter;
  conversationLogger?: ConversationLogger;
  actionDispatcher?: ActionDispatcher;
  trendResearchTool?: TrendResearchTool;
  scoringTool?: ScoringTool;
  evaluationTool?: EvaluationTool;
}

/**
 * React Orchestrator
 * Core ReAct loop orchestration with dependency injection
 * Extracted from react-engine.ts for better modularity and testability
 */
export class ReactOrchestrator {
  private state: ReActAgentState;
  private config: ReActConfig;
  
  // Injected dependencies with defaults
  private reasoner: typeof geminiReasoning;
  private trendsClient: typeof trendsAPI;
  private logger: typeof console;
  private rateLimiterInstance: RateLimiter;
  private conversationLoggerInstance: ConversationLogger;
  private actionDispatcherInstance: ActionDispatcher;
  private trendResearchToolInstance: TrendResearchTool;
  private scoringToolInstance: ScoringTool;
  private evaluationToolInstance: EvaluationTool;

  // Action handlers for dispatcher
  private actionHandlers: ActionHandlers;

  constructor(
    problemId: string,
    problemDescription: string,
    config: Partial<ReActConfig> = {},
    dependencies: ReactOrchestratorDependencies = {}
  ) {
    this.config = { ...DEFAULT_REACT_CONFIG, ...config };
    
    // Initialize state
    this.state = {
      problem_id: problemId,
      problem_description: problemDescription,
      current_iteration: 0,
      max_iterations: this.config.max_iterations,
      start_time: Date.now(),
      
      conversation_log: [],
      react_iterations: [],
      search_strategies: [],
      collected_trend_data: new Map(),
      api_call_count: 0,
      
      is_completed: false,
      is_failed: false
    };

    // Inject dependencies with defaults
    this.reasoner = dependencies.reasoner || geminiReasoning;
    this.trendsClient = dependencies.trendsClient || trendsAPI;
    this.logger = dependencies.logger || console;
    this.rateLimiterInstance = dependencies.rateLimiter || rateLimiter;
    this.conversationLoggerInstance = dependencies.conversationLogger || conversationLogger;
    this.actionDispatcherInstance = dependencies.actionDispatcher || actionDispatcher;
    this.trendResearchToolInstance = dependencies.trendResearchTool || trendResearchTool;
    this.scoringToolInstance = dependencies.scoringTool || scoringTool;
    this.evaluationToolInstance = dependencies.evaluationTool || evaluationTool;

    // Set up action handlers
    this.actionHandlers = {
      keyword_trend: this.handleKeywordTrendAction.bind(this),
      calculate_trend_score: this.handleCalculateTrendScoreAction.bind(this),
      finish_evaluation: this.handleFinishEvaluationAction.bind(this)
    };

    this.logger.log(`🤖 React Orchestrator initialized for problem: "${problemDescription.substring(0, 50)}..."`);
  }

  /**
   * Execute the complete ReAct loop
   * Returns TrendEvaluation or throws error
   */
  async execute(): Promise<TrendEvaluation> {
    try {
      this.logger.log(`🚀 Starting ReAct evaluation for problem: ${this.state.problem_id}`);
      
      // Reset cost tracking for this evaluation
      this.reasoner.resetTokenTracking();
      
      // Add initial system message
      this.conversationLoggerInstance.logUser(
        this.state, 
        `Analyze this business problem for market trends and opportunities: "${this.state.problem_description}"`
      );
      
      // Main ReAct loop
      while (!this.state.is_completed && !this.state.is_failed && this.state.current_iteration < this.state.max_iterations) {
        const iteration = await this.executeReActIteration();
        this.state.react_iterations.push(iteration);
        this.state.current_iteration++;
        
        this.logger.log(`✅ Iteration ${this.state.current_iteration} completed: ${iteration.action}`);
        
        // Rate limiting between iterations
        if (!this.state.is_completed && this.state.current_iteration < this.state.max_iterations) {
          await this.rateLimiterInstance.wait(this.config.rate_limit_ms);
        }
      }
      
      // Check completion status
      if (this.state.is_failed) {
        throw new Error(`ReAct agent failed: ${this.state.last_error || 'Unknown error'}`);
      }
      
      if (!this.state.is_completed) {
        throw new Error(`ReAct agent reached max iterations (${this.state.max_iterations}) without completion`);
      }
      
      // Generate final result
      const result = await this.generateFinalResult();
      this.logger.log(`🎯 ReAct evaluation completed successfully in ${Date.now() - this.state.start_time}ms`);
      
      return result;
      
    } catch (error) {
      this.logger.error('❌ ReAct execution failed:', error);
      this.state.is_failed = true;
      this.state.last_error = error instanceof Error ? error.message : String(error);
      throw error;
    }
  }

  /**
   * Execute a single ReAct iteration
   * Uses injected reasoning engine for intelligent reasoning
   */
  private async executeReActIteration(): Promise<ReActIteration> {
    const iterationStart = Date.now();
    const iteration = this.state.current_iteration + 1;
    
    this.logger.log(`🔄 Executing iteration ${iteration}/${this.state.max_iterations}`);
    
    // Generate reasoning using injected reasoner
    const reasoning = await this.reasoner.generateReActStep(this.state, iteration);
    const thought = reasoning.thought;
    const action = reasoning.action;
    
    // Log the reasoning process
    this.conversationLoggerInstance.logAssistant(this.state, `THOUGHT: ${thought}\nACTION: ${action}`);
    
    // Execute the action using dispatcher
    const observation = await this.actionDispatcherInstance.dispatchAction(
      action, 
      this.actionHandlers, 
      this.state
    );
    
    // Log the observation
    this.conversationLoggerInstance.logTool(this.state, observation);
    
    // Generate reflection using injected reasoner
    const reflection = await this.reasoner.generateReflection(this.state, iteration, observation);
    
    const reActIteration: ReActIteration = {
      iteration,
      thought,
      action,
      observation,
      reflection,
      timestamp: new Date().toISOString(),
      duration_ms: Date.now() - iterationStart
    };
    
    // Validate with schema
    ReActIterationSchema.parse(reActIteration);
    
    return reActIteration;
  }

  /**
   * Handle keyword trend research action using extracted tool
   */
  private async handleKeywordTrendAction(action: string): Promise<string> {
    const keywords = this.trendResearchToolInstance.extractKeywordsFromAction(action);
    return await this.trendResearchToolInstance.executeTrendResearch(
      keywords, 
      this.config.geo_targets, 
      this.state
    );
  }

  /**
   * Handle trend score calculation action using extracted tool
   */
  private async handleCalculateTrendScoreAction(action: string): Promise<string> {
    try {
      // Check if we have trend data
      if (this.state.collected_trend_data.size === 0) {
        return 'Error: No trend data available for scoring. Need to research keywords first.';
      }
      
      // Get the best keyword data using scoring tool
      const bestData = this.scoringToolInstance.getBestKeywordData(this.state.collected_trend_data);
      
      if (!bestData) {
        return 'Error: No valid trend data found for scoring';
      }
      
      // Calculate trend score
      const trendScore = await this.scoringToolInstance.calculateTrendScore(
        bestData.bestTrends, 
        this.state.problem_description
      );
      this.state.trend_score = trendScore;
      
      // Format result using scoring tool
      return this.scoringToolInstance.formatScoreResult(trendScore, bestData.bestKeyword);
      
    } catch (error) {
      return `Error calculating trend score: ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  /**
   * Handle finish evaluation action using extracted tool
   */
  private async handleFinishEvaluationAction(action: string): Promise<string> {
    try {
      if (!this.state.trend_score) {
        return 'Error: Cannot finish evaluation without trend score. Need to calculate trends first.';
      }
      
      this.logger.log('🏁 Finishing evaluation with trend score and assessment...');
      
      // Generate opportunity assessment using evaluation tool
      const opportunityAssessment = this.evaluationToolInstance.generateOpportunityAssessment(this.state.trend_score);
      this.state.opportunity_assessment = opportunityAssessment;
      
      try {
        await this.evaluationToolInstance.finishEvaluation(
          this.state.trend_score,
          opportunityAssessment,
          'Evaluation completed based on trend analysis and market research'
        );
        
        // Mark as completed regardless of tool result since we have all required data
        this.state.is_completed = true;
        this.logger.log('✅ ReAct evaluation marked as completed');
        
        return this.evaluationToolInstance.formatCompletionMessage(opportunityAssessment, this.state.trend_score);
        
      } catch (toolError) {
        // Even if tool fails, we have the data needed to complete
        this.state.is_completed = true;
        this.logger.log('⚠️ Tool call failed but evaluation data is complete, marking as finished');
        return this.evaluationToolInstance.formatCompletionMessageWithWarnings(opportunityAssessment);
      }
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.logger.error('❌ Failed to finish evaluation:', errorMessage);
      return `Error finishing evaluation: ${errorMessage}`;
    }
  }

  /**
   * Generate final TrendEvaluation result
   */
  private async generateFinalResult(): Promise<TrendEvaluation> {
    if (!this.state.trend_score || !this.state.opportunity_assessment) {
      throw new Error('Cannot generate final result: missing trend score or opportunity assessment');
    }
    
    // Get cost breakdown from accumulated API calls
    const costBreakdown = this.reasoner.getTotalCostBreakdown(this.state.problem_id);
    
    // Display cost summary
    this.logger.log(`💰 ${GeminiCostCalculator.generateCostSummary('trend-evaluator', costBreakdown)}`);
    
    const result: TrendEvaluation = {
      problem_id: this.state.problem_id,
      search_strategies: this.state.search_strategies,
      trend_score: this.state.trend_score,
      opportunity_assessment: this.state.opportunity_assessment,
      evaluation_timestamp: new Date().toISOString(),
      conversation_log: this.state.conversation_log,
      processing_metadata: {
        model: 'gemini-2.5-pro',
        total_iterations: this.state.current_iteration,
        total_api_calls: this.state.api_call_count,
        processing_time_ms: Date.now() - this.state.start_time,
        success: this.state.is_completed && !this.state.is_failed,
        error_message: this.state.last_error,
        cost_breakdown: costBreakdown
      }
    };
    
    // Validate with schema
    TrendEvaluationSchema.parse(result);
    return result;
  }

  /**
   * Get current state for debugging and testing
   */
  public getState(): Readonly<ReActAgentState> {
    return { ...this.state };
  }
  
  /**
   * Get current configuration for debugging and testing
   */
  public getConfig(): Readonly<ReActConfig> {
    return { ...this.config };
  }
}

// Export singleton factory function for easy use
export function createReactOrchestrator(
  problemId: string,
  problemDescription: string,
  config?: Partial<ReActConfig>,
  dependencies?: ReactOrchestratorDependencies
): ReactOrchestrator {
  return new ReactOrchestrator(problemId, problemDescription, config, dependencies);
}