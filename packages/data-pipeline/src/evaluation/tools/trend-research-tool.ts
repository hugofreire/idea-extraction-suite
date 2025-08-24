import { GoogleTrendsResult, trendsAPI } from '../../core/trends-api.js';
import { ReActAgentState, SearchStrategy } from '@idea-extraction/shared';

export interface TrendResearchConfig {
  geo_targets: string[];
  max_keywords: number;
}

/**
 * Trend Research Tool
 * Handles keyword trend research using Google Ads API
 * Extracted from react-engine.ts for better modularity and testability
 */
export class TrendResearchTool {
  private trendsClient: typeof trendsAPI;

  constructor(trendsClient = trendsAPI) {
    this.trendsClient = trendsClient;
  }

  /**
   * Execute trend research for given keywords
   * @param keywords - Array of keywords to research
   * @param geoTargets - Geographic targets for research
   * @param state - Agent state for tracking and logging
   * @returns Promise<string> - Research results summary
   */
  async executeTrendResearch(
    keywords: string[], 
    geoTargets: string[], 
    state: ReActAgentState
  ): Promise<string> {
    const results: string[] = [];
    
    // Add search strategy for first execution
    if (state.search_strategies.length === 0) {
      state.search_strategies.push({
        keywords: keywords.slice(0, 3),
        rationale: `Selected keywords based on problem analysis: "${state.problem_description}"`,
        expected_search_intent: 'Users seeking solutions for productivity and time management challenges',
        priority: 1
      });
    }
    
    // Use only the best keyword for focused search
    for (const keyword of keywords.slice(0, 1)) {
      try {
        console.log(`🎯 Searching Google Ads for keyword: "${keyword}"`);
        const trends = await this.keywordTrend(keyword, geoTargets);
        state.collected_trend_data.set(keyword, trends);
        state.api_call_count++;
        
        if (trends.length > 0) {
          const avg = Math.round(trends.reduce((sum, t) => sum + t.searches, 0) / trends.length);
          console.log(`📊 Found ${trends.length} months of data for "${keyword}": ${avg} avg searches/month`);
          results.push(`${keyword}: ${trends.length} months, ${avg} avg searches/month`);
        } else {
          console.log(`⚠️ No trend data found for "${keyword}"`);
          results.push(`${keyword}: No trend data available`);
        }
        
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        console.error(`❌ Error searching "${keyword}": ${errorMsg}`);
        results.push(`${keyword}: Error - ${errorMsg}`);
      }
    }
    
    return `Keyword trend research completed: ${results.join('; ')}`;
  }

  /**
   * Core keyword trend lookup
   * @param keyword - Search term to analyze
   * @param geoTargets - Array of geo target codes
   * @returns Promise<GoogleTrendsResult[]> - Trend data
   */
  private async keywordTrend(keyword: string, geoTargets?: string[]): Promise<GoogleTrendsResult[]> {
    console.log(`🔍 Tool: keyword_trend("${keyword}")`);
    return await this.trendsClient.keywordTrend(keyword, geoTargets);
  }

  /**
   * Extract keywords from action string (helper method)
   * @param action - Action string containing keywords
   * @returns string[] - Array of extracted keywords
   */
  extractKeywordsFromAction(action: string): string[] {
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
}

// Export singleton instance for easy use
export const trendResearchTool = new TrendResearchTool();