/**
 * Action Parser Utility
 * Handles parsing of action strings from the Gemini reasoning system
 * Extracted from react-engine.ts for better testability and separation of concerns
 */

export interface ParsedAction {
  type: 'keyword_trend' | 'calculate_trend_score' | 'finish_evaluation' | 'unknown';
  payload: any;
  originalAction: string;
}

export interface ParseError {
  error: string;
  originalAction: string;
}

export type ParseResult = ParsedAction | ParseError;

/**
 * Action Parser Class
 * Parses action strings and extracts action type and payload
 */
export class ActionParser {
  
  /**
   * Parse action string into structured action object
   * @param action - Raw action string from Gemini
   * @returns ParseResult - Parsed action or error
   */
  parseAction(action: string): ParseResult {
    try {
      const lowerAction = action.toLowerCase();
      
      // Parse action to determine which tool to call (check most specific patterns first)
      if (lowerAction.includes('calculate_trend_score') || (lowerAction.includes('calculate') && lowerAction.includes('score'))) {
        return {
          type: 'calculate_trend_score',
          payload: this.extractScorePayload(action),
          originalAction: action
        };
      } else if (lowerAction.includes('finish_evaluation') || (lowerAction.includes('finish') && lowerAction.includes('evaluation'))) {
        return {
          type: 'finish_evaluation',
          payload: this.extractEvaluationPayload(action),
          originalAction: action
        };
      } else if (lowerAction.includes('keyword_trend') || lowerAction.includes('research') || lowerAction.includes('trend')) {
        return {
          type: 'keyword_trend',
          payload: this.extractKeywordPayload(action),
          originalAction: action
        };
      } else {
        return {
          type: 'unknown',
          payload: null,
          originalAction: action
        };
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return {
        error: `Failed to parse action: ${errorMessage}`,
        originalAction: action
      };
    }
  }

  /**
   * Extract keywords payload from trend research action
   * @param action - Action string
   * @returns object - Extracted keywords
   */
  private extractKeywordPayload(action: string): { keywords: string[] } {
    const keywords = this.extractKeywordsFromAction(action);
    return { keywords };
  }

  /**
   * Extract score calculation payload (currently no specific payload needed)
   * @param action - Action string
   * @returns object - Empty payload for scoring
   */
  private extractScorePayload(action: string): {} {
    return {}; // Score calculation uses state data, no payload needed
  }

  /**
   * Extract evaluation payload (currently no specific payload needed)
   * @param action - Action string
   * @returns object - Empty payload for evaluation
   */
  private extractEvaluationPayload(action: string): {} {
    return {}; // Evaluation uses accumulated state data, no payload needed
  }

  /**
   * Extract keywords from action string (from original implementation)
   * @param action - Action string containing keywords
   * @returns string[] - Array of extracted keywords
   */
  private extractKeywordsFromAction(action: string): string[] {
    console.log(`🔍 Extracting keywords from action: "${action}"`);
    
    // Try to parse JSON keywords from Gemini's action
    try {
      // Look for JSON array in the action string
      const jsonMatch = action.match(/\{[^}]*"keywords":\s*\[([^\]]*)\][^}]*\}/);
      if (jsonMatch) {
        const keywordsContent = jsonMatch[1];
        // Extract quoted strings from the array
        const keywordMatches = keywordsContent.match(/"([^"]+)"/g);
        if (keywordMatches) {
          const extractedKeywords = keywordMatches.map(match => match.replace(/"/g, ''));
          console.log(`✅ Extracted ${extractedKeywords.length} keywords from Gemini: ${extractedKeywords.slice(0, 3).join(', ')}${extractedKeywords.length > 3 ? '...' : ''}`);
          // Use first keyword for actual search (Google Ads API limitation)
          return extractedKeywords.slice(0, 1);
        }
      }
    } catch (error) {
      console.log(`⚠️ Failed to parse keywords from action: ${error}`);
    }
    
    // No fallback heuristics - let the system fail properly
    console.error(`❌ Gemini did not provide valid keyword JSON in action: "${action}"`);
    throw new Error(`Invalid action format: Gemini must provide keywords in JSON format like: keyword_trend {"keywords": ["search term"]}`);
  }

  /**
   * Check if parse result is an error
   * @param result - Parse result to check
   * @returns boolean - True if result is a parse error
   */
  static isParseError(result: ParseResult): result is ParseError {
    return 'error' in result;
  }

  /**
   * Get available action types
   * @returns string[] - List of supported action types
   */
  getAvailableActions(): string[] {
    return ['keyword_trend', 'calculate_trend_score', 'finish_evaluation'];
  }
}

// Export singleton instance for easy use
export const actionParser = new ActionParser();