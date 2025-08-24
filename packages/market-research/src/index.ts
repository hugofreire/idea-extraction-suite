/**
 * Market Research Package Exports
 * Google Ads API integration and keyword trend analysis
 */

export { keywordTrend } from './google-ads-trends.js';

// Type exports for Google Ads integration
export interface GoogleAdsTrendData {
  month: string;
  searches: number;
}

export interface KeywordTrendOptions {
  geoTargetIds?: string[];
  dateRange?: {
    start: string;
    end: string;
  };
}