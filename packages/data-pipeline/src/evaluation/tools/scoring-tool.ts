import { GoogleTrendsResult } from '../../core/trends-api.js';
import { TrendScore } from '@idea-extraction/shared';

/**
 * Scoring Tool
 * Handles trend score calculations based on Google Ads data
 * Extracted from react-engine.ts for better modularity and testability
 */
export class ScoringTool {
  
  /**
   * Calculate comprehensive trend score based on search data and problem context
   * @param searchData - Google Ads trend data
   * @param problemContext - Business problem description for context
   * @returns Promise<TrendScore> - Calculated trend score
   */
  async calculateTrendScore(searchData: GoogleTrendsResult[], problemContext: string): Promise<TrendScore> {
    console.log(`📊 Tool: calculate_trend_score (${searchData.length} data points)`);
    
    // Calculate scores based on the trend data
    const totalSearches = searchData.reduce((sum, data) => sum + data.searches, 0);
    const avgSearches = searchData.length > 0 ? totalSearches / searchData.length : 0;
    
    // Volume score (logarithmic scale)
    let volumeScore = 0;
    if (avgSearches > 100000) volumeScore = 100;
    else if (avgSearches > 50000) volumeScore = 90;
    else if (avgSearches > 10000) volumeScore = 75;
    else if (avgSearches > 5000) volumeScore = 60;
    else if (avgSearches > 1000) volumeScore = 40;
    else if (avgSearches > 100) volumeScore = 20;
    else volumeScore = 10;
    
    // Momentum score (compare recent vs older periods)
    let momentum = 0;
    if (searchData.length >= 6) {
      const sortedData = [...searchData].sort((a, b) => b.month.localeCompare(a.month));
      const recent3 = sortedData.slice(0, 3).reduce((sum, d) => sum + d.searches, 0) / 3;
      const older3 = sortedData.slice(3, 6).reduce((sum, d) => sum + d.searches, 0) / 3;
      
      if (older3 > 0) {
        momentum = Math.round(((recent3 - older3) / older3) * 100);
        momentum = Math.max(-100, Math.min(100, momentum)); // Clamp to [-100, 100]
      }
    }
    
    // Market timing
    let marketTiming: 'early' | 'growth' | 'mature' | 'declining' = 'mature';
    if (momentum > 20) marketTiming = 'growth';
    else if (momentum < -20) marketTiming = 'declining';
    else if (avgSearches < 1000) marketTiming = 'early';
    
    // Overall score
    const overallScore = Math.round((volumeScore * 0.6) + ((momentum + 100) / 2 * 0.4));
    
    return {
      overall_score: overallScore,
      search_volume_score: volumeScore,
      trend_momentum: momentum,
      market_timing: marketTiming,
      search_data: searchData,
      confidence_level: searchData.length >= 12 ? 0.9 : searchData.length >= 6 ? 0.7 : 0.5,
      data_quality: searchData.length >= 12 ? 'excellent' : searchData.length >= 6 ? 'good' : 'fair'
    };
  }

  /**
   * Get best keyword data from collected trend data
   * @param collectedTrendData - Map of keywords to their trend data
   * @returns {bestKeyword: string, bestTrends: GoogleTrendsResult[], maxSearches: number} | null
   */
  getBestKeywordData(collectedTrendData: Map<string, GoogleTrendsResult[]>): {
    bestKeyword: string;
    bestTrends: GoogleTrendsResult[];
    maxSearches: number;
  } | null {
    let bestKeyword = '';
    let bestTrends: GoogleTrendsResult[] = [];
    let maxSearches = 0;
    
    for (const [keyword, trends] of collectedTrendData.entries()) {
      if (trends.length > 0) {
        const avgSearches = trends.reduce((sum, t) => sum + t.searches, 0) / trends.length;
        if (avgSearches > maxSearches) {
          maxSearches = avgSearches;
          bestKeyword = keyword;
          bestTrends = trends;
        }
      }
    }
    
    if (bestTrends.length === 0) {
      return null;
    }
    
    return { bestKeyword, bestTrends, maxSearches };
  }

  /**
   * Format trend score for display
   * @param trendScore - Calculated trend score
   * @param bestKeyword - The keyword used for scoring
   * @returns string - Formatted display string
   */
  formatScoreResult(trendScore: TrendScore, bestKeyword: string): string {
    return `Trend score calculated for "${bestKeyword}": Overall ${trendScore.overall_score}/100, Volume ${trendScore.search_volume_score}/100, Momentum ${trendScore.trend_momentum}, Timing: ${trendScore.market_timing}`;
  }
}

// Export singleton instance for easy use
export const scoringTool = new ScoringTool();