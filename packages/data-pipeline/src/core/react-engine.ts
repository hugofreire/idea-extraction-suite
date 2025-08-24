import { 
  ReActAgentState, 
  TrendEvaluation,
  ReActConfig
} from '@idea-extraction/shared';

import { ReactOrchestrator, ReactOrchestratorDependencies } from '../evaluation/react-orchestrator';

/**
 * ReAct Agent - Thin Wrapper
 * 
 * This is now a thin wrapper around ReactOrchestrator for backward compatibility.
 * The actual implementation has been extracted to modular components for better
 * testability, maintainability, and separation of concerns.
 * 
 * Public API remains exactly the same:
 * - new ReActAgent(problemId, problemDescription, config)
 * - agent.execute()
 * - agent.getState()
 * - agent.getConfig()
 */
export class ReActAgent {
  private orchestrator: ReactOrchestrator;

  constructor(
    problemId: string, 
    problemDescription: string, 
    config: Partial<ReActConfig> = {},
    dependencies?: ReactOrchestratorDependencies
  ) {
    // Delegate to ReactOrchestrator with dependency injection support
    this.orchestrator = new ReactOrchestrator(
      problemId, 
      problemDescription, 
      config,
      dependencies
    );
  }

  /**
   * Execute the complete ReAct evaluation
   * @returns Promise<TrendEvaluation> - Complete evaluation result
   */
  async execute(): Promise<TrendEvaluation> {
    return await this.orchestrator.execute();
  }

  /**
   * Get current agent state (for debugging/testing)
   * @returns Readonly<ReActAgentState> - Current state snapshot
   */
  public getState(): Readonly<ReActAgentState> {
    return this.orchestrator.getState();
  }
  
  /**
   * Get current configuration (for debugging/testing)  
   * @returns Readonly<ReActConfig> - Current configuration
   */
  public getConfig(): Readonly<ReActConfig> {
    return this.orchestrator.getConfig();
  }
}

// Maintain backward compatibility - class is still exported as before