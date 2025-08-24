import { ConversationLog, ConversationLogSchema, ReActAgentState } from '@idea-extraction/shared';

/**
 * Conversation Logger Utility
 * Centralized logging helper with validation for conversation logs
 * Extracted from react-engine.ts for better consistency and maintainability
 */

export type LogRole = 'user' | 'assistant' | 'tool';

/**
 * Conversation Logger Class
 * Handles consistent conversation logging with schema validation
 */
export class ConversationLogger {
  
  /**
   * Add a log entry to the conversation log with validation
   * @param state - Agent state containing conversation log
   * @param role - Role of the log entry ('user' | 'assistant' | 'tool')
   * @param content - Content of the log entry
   * @param toolCalls - Optional tool calls data
   */
  log(state: ReActAgentState, role: LogRole, content: string, toolCalls?: any[]): void {
    const entry: ConversationLog = {
      role,
      content,
      tool_calls: toolCalls,
      timestamp: new Date().toISOString()
    };
    
    // Validate with Zod schema before adding
    try {
      ConversationLogSchema.parse(entry);
      state.conversation_log.push(entry);
      console.log(`📝 Logged ${role} message: "${content.substring(0, 50)}${content.length > 50 ? '...' : ''}"`);
    } catch (error) {
      console.error(`❌ Failed to validate conversation log entry:`, error);
      throw new Error(`Invalid conversation log entry: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Add user message to conversation log
   * @param state - Agent state
   * @param content - User message content
   */
  logUser(state: ReActAgentState, content: string): void {
    this.log(state, 'user', content);
  }

  /**
   * Add assistant message to conversation log
   * @param state - Agent state
   * @param content - Assistant message content
   * @param toolCalls - Optional tool calls
   */
  logAssistant(state: ReActAgentState, content: string, toolCalls?: any[]): void {
    this.log(state, 'assistant', content, toolCalls);
  }

  /**
   * Add tool response to conversation log
   * @param state - Agent state
   * @param content - Tool response content
   */
  logTool(state: ReActAgentState, content: string): void {
    this.log(state, 'tool', content);
  }

  /**
   * Get conversation log summary
   * @param state - Agent state
   * @returns object - Summary of conversation log
   */
  getLogSummary(state: ReActAgentState): {
    totalEntries: number;
    userEntries: number;
    assistantEntries: number;
    toolEntries: number;
    lastEntry?: ConversationLog;
  } {
    const logs = state.conversation_log;
    
    return {
      totalEntries: logs.length,
      userEntries: logs.filter(log => log.role === 'user').length,
      assistantEntries: logs.filter(log => log.role === 'assistant').length,
      toolEntries: logs.filter(log => log.role === 'tool').length,
      lastEntry: logs.length > 0 ? logs[logs.length - 1] : undefined
    };
  }

  /**
   * Clear conversation log (for testing or reset)
   * @param state - Agent state
   */
  clearLog(state: ReActAgentState): void {
    state.conversation_log = [];
    console.log('🧹 Conversation log cleared');
  }

  /**
   * Export conversation log for debugging or analysis
   * @param state - Agent state
   * @returns ConversationLog[] - Copy of conversation log
   */
  exportLog(state: ReActAgentState): ConversationLog[] {
    return [...state.conversation_log];
  }

  /**
   * Format conversation log for display
   * @param state - Agent state
   * @param maxEntries - Maximum entries to show (default: all)
   * @returns string - Formatted conversation log
   */
  formatLog(state: ReActAgentState, maxEntries?: number): string {
    const logs = maxEntries ? state.conversation_log.slice(-maxEntries) : state.conversation_log;
    
    return logs
      .map((log, index) => `${index + 1}. [${log.role.toUpperCase()}] ${log.content}`)
      .join('\n');
  }
}

// Export singleton instance for easy use
export const conversationLogger = new ConversationLogger();