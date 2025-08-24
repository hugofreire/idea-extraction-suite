import { ParsedAction, ActionParser, actionParser } from './action-parser.js';
import { ReActAgentState } from '@idea-extraction/shared';

/**
 * Action Dispatcher Utility  
 * Handles routing of parsed actions to appropriate tool handlers
 * Extracted from react-engine.ts for better separation of concerns
 */

export type ActionHandler = (action: string, payload: any, state: ReActAgentState) => Promise<string>;

export interface ActionHandlers {
  keyword_trend: ActionHandler;
  calculate_trend_score: ActionHandler;
  finish_evaluation: ActionHandler;
}

/**
 * Action Dispatcher Class
 * Routes parsed actions to appropriate handlers
 */
export class ActionDispatcher {
  private parser: ActionParser;
  
  constructor(parser = actionParser) {
    this.parser = parser;
  }

  /**
   * Dispatch action to appropriate handler
   * @param action - Raw action string
   * @param handlers - Map of action types to handler functions
   * @param state - Current agent state
   * @returns Promise<string> - Handler result or error message
   */
  async dispatchAction(
    action: string, 
    handlers: ActionHandlers, 
    state: ReActAgentState
  ): Promise<string> {
    try {
      // Parse the action first
      const parseResult = this.parser.parseAction(action);
      
      // Check for parse errors
      if (ActionParser.isParseError(parseResult)) {
        console.error(`❌ Action parsing failed: ${parseResult.error}`);
        return `Error parsing action: ${parseResult.error}`;
      }
      
      // Route to appropriate handler
      const handler = handlers[parseResult.type];
      if (handler && parseResult.type !== 'unknown') {
        console.log(`🎯 Dispatching ${parseResult.type} action`);
        return await handler(action, parseResult.payload, state);
      } else {
        const availableActions = this.parser.getAvailableActions();
        return `Unknown action: ${action}. Available actions: ${availableActions.join(', ')}`;
      }
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error(`❌ Action dispatch failed: ${errorMessage}`);
      return `Error dispatching action: ${errorMessage}`;
    }
  }

  /**
   * Get the action type without executing
   * @param action - Raw action string
   * @returns string - Action type ('keyword_trend' | 'calculate_trend_score' | 'finish_evaluation' | 'unknown')
   */
  getActionType(action: string): string {
    const parseResult = this.parser.parseAction(action);
    
    if (ActionParser.isParseError(parseResult)) {
      return 'unknown';
    }
    
    return parseResult.type;
  }

  /**
   * Validate that all required handlers are provided
   * @param handlers - Handler map to validate
   * @returns boolean - True if all handlers are present
   */
  validateHandlers(handlers: Partial<ActionHandlers>): boolean {
    const requiredHandlers = ['keyword_trend', 'calculate_trend_score', 'finish_evaluation'];
    return requiredHandlers.every(handler => typeof handlers[handler as keyof ActionHandlers] === 'function');
  }

  /**
   * Create a simple action result formatter
   * @param actionType - The type of action executed
   * @param result - The result from the handler
   * @returns string - Formatted result
   */
  formatActionResult(actionType: string, result: string): string {
    return `[${actionType.toUpperCase()}] ${result}`;
  }
}

// Export singleton instance for easy use
export const actionDispatcher = new ActionDispatcher();