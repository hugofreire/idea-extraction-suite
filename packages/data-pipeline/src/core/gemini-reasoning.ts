import { GoogleGenAI } from '@google/genai';
import { ReActAgentState, ReActIteration, ConversationLog, GeminiCostCalculator, TokenUsage, CostBreakdown } from '@idea-extraction/shared';
import { GEMINI_API_KEY } from '../utils/config';

// Gemini 2.5 Pro configuration
const client = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

/**
 * Gemini 2.5 Pro integration for ReAct reasoning
 * Replaces mock reasoning with sophisticated AI analysis
 */
export class GeminiReasoningEngine {
  private model: any;
  private tokenUsageHistory: TokenUsage[] = [];
  
  constructor() {
    this.model = client.models.generateContent;
  }
  
  /**
   * Reset token usage tracking for a new evaluation
   */
  resetTokenTracking(): void {
    this.tokenUsageHistory = [];
  }
  
  /**
   * Get aggregated cost breakdown for all API calls
   */
  getTotalCostBreakdown(operationId: string): CostBreakdown {
    if (this.tokenUsageHistory.length === 0) {
      // Return zero cost if no API calls were made
      return {
        input_cost: 0,
        output_cost: 0,
        total_cost: 0,
        currency: 'USD',
        token_usage: {
          input_tokens: 0,
          output_tokens: 0,
          model: 'gemini-2.5-pro',
          timestamp: new Date().toISOString(),
          operation_id: operationId
        }
      };
    }
    
    const aggregatedUsage = GeminiCostCalculator.aggregateTokenUsage(this.tokenUsageHistory);
    return GeminiCostCalculator.calculateCost(aggregatedUsage);
  }

  /**
   * Generate ReAct reasoning using Gemini 2.5 Pro
   * Analyzes the current state and determines next thought/action
   */
  async generateReActStep(
    state: ReActAgentState,
    iteration: number
  ): Promise<{ thought: string; action: string; reflection?: string }> {
    
    const systemPrompt = this.buildSystemPrompt();
    const contextPrompt = this.buildContextPrompt(state, iteration);
    
    try {
      console.log(`🧠 Generating ReAct step ${iteration} with Gemini 2.5 Pro...`);
      
      const response = await client.models.generateContent({
        model: 'models/gemini-2.5-pro',
        contents: [{
          parts: [{ text: systemPrompt + '\n\n' + contextPrompt }]
        }]
      });
      
      // 🆕 Track token usage for this API call
      const tokenUsage = GeminiCostCalculator.createTokenUsage(
        response, 
        'gemini-2.5-pro', 
        `${state.problem_id}-react-step-${iteration}`
      );
      this.tokenUsageHistory.push(tokenUsage);
      
      if (!response.candidates?.[0]?.content?.parts?.[0]?.text) {
        throw new Error('No response from Gemini 2.5 Pro');
      }
      
      const responseText = response.candidates[0].content.parts[0].text;
      console.log('🤖 Gemini reasoning:', responseText.substring(0, 100) + '...');
      
      // Parse the structured response
      return this.parseReActResponse(responseText);
      
    } catch (error) {
      console.error('❌ Gemini reasoning failed, falling back to mock:', error);
      // Fallback to mock reasoning if Gemini fails
      return this.generateMockReasoning(state, iteration);
    }
  }

  /**
   * Generate reflection after observing tool results
   */
  async generateReflection(
    state: ReActAgentState,
    iteration: number,
    observation: string
  ): Promise<string> {
    
    const reflectionPrompt = this.buildReflectionPrompt(state, iteration, observation);
    
    try {
      console.log(`🤔 Generating reflection ${iteration} with Gemini 2.5 Pro...`);
      
      const response = await client.models.generateContent({
        model: 'models/gemini-2.5-pro',
        contents: [{
          parts: [{ text: reflectionPrompt }]
        }]
      });
      
      // 🆕 Track token usage for this API call
      const tokenUsage = GeminiCostCalculator.createTokenUsage(
        response, 
        'gemini-2.5-pro', 
        `${state.problem_id}-reflection-${iteration}`
      );
      this.tokenUsageHistory.push(tokenUsage);
      
      if (!response.candidates?.[0]?.content?.parts?.[0]?.text) {
        return 'Generated reflection based on the observed results.';
      }
      
      const reflection = response.candidates[0].content.parts[0].text.trim();
      console.log('💭 Gemini reflection:', reflection.substring(0, 80) + '...');
      
      return reflection;
      
    } catch (error) {
      console.error('❌ Reflection generation failed:', error);
      return `Based on the observation, I can see ${observation.includes('completed') ? 'progress' : 'challenges'} in the analysis. Moving forward accordingly.`;
    }
  }

  /**
   * Build system prompt for market research analyst persona
   */
  private buildSystemPrompt(): string {
    return `You are a senior market research analyst specializing in business opportunity evaluation. Your expertise includes:

- Search trend analysis and market sizing
- Business opportunity assessment and validation
- Strategic keyword research and competitive analysis
- Market timing and entry strategy recommendations

Your task is to analyze business problems using a structured ReAct (Reasoning + Acting) approach:
1. THOUGHT: Analyze the situation and determine what information you need
2. ACTION: Specify which tool to use and with what parameters
3. (After seeing results) REFLECTION: Interpret the data and plan next steps

Available tools:
- keyword_trend: Research Google Ads search volume for a specific keyword
- calculate_trend_score: Analyze collected trend data to generate market timing scores
- finish_evaluation: Complete the evaluation with final business opportunity assessment

Respond with this exact format:
THOUGHT: [Your reasoning about what to do next]
ACTION: [Exact format below]

REQUIRED ACTION FORMATS:

For keyword research:
ACTION: keyword_trend {"keywords": ["single search term"]}

For trend analysis:
ACTION: calculate_trend_score

For completing evaluation:
ACTION: finish_evaluation

CRITICAL KEYWORD REQUIREMENTS:
- Use ONE short, simple keyword that people actually type in Google
- Examples: "email management", "parental control", "task management", "video call fatigue"
- AVOID: Long phrases, technical jargon, multiple words
- Think like a frustrated user searching for solutions

EXAMPLE:
THOUGHT: I need to research search volume for email management solutions.
ACTION: keyword_trend {"keywords": ["email management"]}

Be strategic, thorough, and data-driven in your analysis.`;
  }

  /**
   * Build context prompt with current state information
   */
  private buildContextPrompt(state: ReActAgentState, iteration: number): string {
    let context = `BUSINESS PROBLEM ANALYSIS - ITERATION ${iteration}

Problem: "${state.problem_description}"
Problem ID: ${state.problem_id}

Current Status:
- Iteration: ${iteration}/${state.max_iterations}
- API Calls Made: ${state.api_call_count}
- Research Progress: ${this.summarizeProgress(state)}

`;

    // Add conversation history for context
    if (state.conversation_log.length > 0) {
      context += `Previous Interactions:\n`;
      state.conversation_log.slice(-3).forEach((log, index) => {
        context += `${log.role}: ${log.content.substring(0, 200)}...\n`;
      });
    }

    // Add collected data summary
    if (state.collected_trend_data.size > 0) {
      context += `\nCollected Trend Data:\n`;
      for (const [keyword, trends] of state.collected_trend_data.entries()) {
        if (trends.length > 0) {
          const avg = Math.round(trends.reduce((sum, t) => sum + t.searches, 0) / trends.length);
          context += `- ${keyword}: ${trends.length} months, ${avg} avg searches/month\n`;
        } else {
          context += `- ${keyword}: No data available\n`;
        }
      }
    }

    // Add current objective based on iteration and state
    if (state.opportunity_assessment && state.trend_score) {
      context += `\nSTATUS: ✅ READY TO FINISH - All data collected (trends + scores + assessment)`;
      context += `\nNEXT ACTION: Use 'finish_evaluation' to complete the evaluation.`;
    } else if (state.trend_score && state.collected_trend_data.size > 0) {
      context += `\nSTATUS: 🔢 Trend scoring complete, need final assessment`;
      context += `\nNEXT ACTION: Use 'finish_evaluation' to complete the evaluation.`;
    } else if (state.collected_trend_data.size > 0) {
      context += `\nSTATUS: 📊 Trend data collected, need to calculate scores`;
      context += `\nNEXT ACTION: Use 'calculate_trend_score' to analyze the collected data.`;
    } else {
      context += `\nSTATUS: 🔍 Starting analysis, need trend data`;
      context += `\nNEXT ACTION: Use 'keyword_trend' to research market trends.`;
    }

    context += `\n\nWhat should be your next THOUGHT and ACTION?`;

    return context;
  }

  /**
   * Build reflection prompt after observing results
   */
  private buildReflectionPrompt(state: ReActAgentState, iteration: number, observation: string): string {
    return `You are analyzing business problem: "${state.problem_description}"

In iteration ${iteration}, you took an action and observed:
"${observation}"

Provide a brief reflection (2-3 sentences) on:
1. What this observation tells you about the market opportunity
2. What you should focus on next
3. How confident you are in the current direction

Keep it concise and actionable.`;
  }

  /**
   * Parse structured response from Gemini 2.5 Pro
   */
  private parseReActResponse(responseText: string): { thought: string; action: string } {
    const lines = responseText.trim().split('\n');
    let thought = '';
    let action = '';
    
    // Try to find THOUGHT and ACTION lines
    for (const line of lines) {
      const trimmedLine = line.trim();
      if (trimmedLine.toUpperCase().startsWith('THOUGHT:')) {
        thought = trimmedLine.substring(8).trim();
      } else if (trimmedLine.toUpperCase().startsWith('ACTION:')) {
        action = trimmedLine.substring(7).trim();
      }
    }
    
    // If no explicit ACTION found, try to extract from thought or text
    if (!action && thought) {
      if (thought.toLowerCase().includes('calculate') || thought.toLowerCase().includes('score')) {
        action = 'calculate_trend_score';
      } else if (thought.toLowerCase().includes('finish') || thought.toLowerCase().includes('complete')) {
        action = 'finish_evaluation';
      } else {
        action = 'keyword_trend';
      }
    }
    
    // Final fallback parsing if exact format not found
    if (!thought || !action) {
      const fallback = this.extractReasoningFromText(responseText);
      thought = fallback.thought || 'Analyzing the business problem and market opportunity.';
      action = fallback.action || 'keyword_trend';
    }
    
    return { thought, action };
  }

  /**
   * Extract reasoning from free-form text (fallback)
   */
  private extractReasoningFromText(text: string): { thought: string; action: string } {
    const lowerText = text.toLowerCase();
    
    let action = 'keyword_trend';
    
    if (lowerText.includes('calculate') || lowerText.includes('score') || lowerText.includes('analyze data') || lowerText.includes('trend score')) {
      action = 'calculate_trend_score';
    } else if (lowerText.includes('finish') || lowerText.includes('complete') || lowerText.includes('evaluation') || lowerText.includes('assessment')) {
      action = 'finish_evaluation';
    }
    
    return {
      thought: text.substring(0, 300) + (text.length > 300 ? '...' : ''),
      action: action
    };
  }

  /**
   * Summarize current progress for context
   */
  private summarizeProgress(state: ReActAgentState): string {
    const dataPoints = state.collected_trend_data.size;
    const hasScore = state.trend_score !== undefined;
    const hasAssessment = state.opportunity_assessment !== undefined;
    
    if (hasAssessment) return 'Evaluation complete';
    if (hasScore) return 'Trend scoring complete';
    if (dataPoints > 0) return `${dataPoints} keywords researched`;
    return 'Starting analysis';
  }

  /**
   * Fallback mock reasoning with state-aware progression
   */
  private generateMockReasoning(state: ReActAgentState, iteration: number): { thought: string; action: string } {
    // State-aware progression (more reliable than iteration-based)
    if (state.opportunity_assessment && state.trend_score) {
      return {
        thought: 'All data has been collected and analyzed. Ready to complete the evaluation.',
        action: 'finish_evaluation'
      };
    } else if (state.trend_score && state.collected_trend_data.size > 0) {
      return {
        thought: 'Trend scoring is complete. Time to finalize the opportunity assessment.',
        action: 'finish_evaluation'
      };
    } else if (state.collected_trend_data.size > 0) {
      return {
        thought: 'Trend data has been collected. Now I need to calculate market scores and timing analysis.',
        action: 'calculate_trend_score'
      };
    } else {
      return {
        thought: 'Starting market research by identifying and analyzing relevant search trends for this business problem.',
        action: 'keyword_trend'
      };
    }
  }
}

// Export singleton instance
export const geminiReasoning = new GeminiReasoningEngine();