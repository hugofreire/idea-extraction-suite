import { z } from 'zod';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Types matching RFC specification
const GoogleTrendsResultSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/), // "YYYY-MM" format
  searches: z.number().min(0)
});

export type GoogleTrendsResult = z.infer<typeof GoogleTrendsResultSchema>;

const TrendsResponseSchema = z.array(GoogleTrendsResultSchema);

// Configuration  
const TRENDS_TOOL_PATH = '../../../market-research/src/google-ads-trends.js';
const REQUEST_TIMEOUT = 30000; // 30 seconds
const DEFAULT_GEO_TARGET = '2840'; // US

/**
 * TypeScript wrapper for the existing Google Ads trends tool
 * Provides type safety, error handling, and timeout management
 */
export class TrendsAPI {
  private toolPath: string;

  constructor() {
    this.toolPath = path.resolve(__dirname, TRENDS_TOOL_PATH);
  }

  /**
   * Fetch keyword trend data using the existing Node.js tool
   * @param keyword - Search term to analyze
   * @param geoTargets - Array of geo target codes (default: US)
   * @returns Promise<GoogleTrendsResult[]>
   */
  async keywordTrend(
    keyword: string, 
    geoTargets: string[] = [DEFAULT_GEO_TARGET]
  ): Promise<GoogleTrendsResult[]> {
    
    console.log(`🔍 Fetching trends for: "${keyword}" (geo: ${geoTargets.join(',')})`);
    
    if (!keyword || keyword.trim().length === 0) {
      throw new Error('Keyword cannot be empty');
    }

    if (keyword.length > 100) {
      throw new Error('Keyword too long (max 100 characters)');
    }

    try {
      const startTime = Date.now();
      
      // Execute the existing Node.js tool
      const result = await this.executeToolCommand(keyword, geoTargets);
      
      const duration = Date.now() - startTime;
      console.log(`⚡ API call completed in ${duration}ms`);
      
      // Parse and validate the response
      if (result.trim() === '' || result.includes('No historical metrics found')) {
        console.log(`⚠️  No trend data available for: "${keyword}"`);
        return [];
      }

      // Extract data from the table output
      const trendsData = this.parseToolOutput(result);
      
      // Validate with Zod schema
      const validatedData = TrendsResponseSchema.parse(trendsData);
      
      console.log(`✅ Retrieved ${validatedData.length} months of trend data`);
      return validatedData;
      
    } catch (error) {
      console.error(`❌ Trends API error for "${keyword}":`, error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to fetch trends for "${keyword}": ${errorMessage}`);
    }
  }

  /**
   * Execute the Google Ads trends tool as a child process
   */
  private executeToolCommand(keyword: string, geoTargets: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      const args = [this.toolPath, keyword];
      
      // Add geo targets if specified (the tool supports single geo target)
      if (geoTargets.length > 0) {
        args.push(geoTargets[0]); // Use first geo target
      }

      const child = spawn('node', args, {
        stdio: ['pipe', 'pipe', 'pipe'],
        timeout: REQUEST_TIMEOUT,
        cwd: path.resolve(__dirname, '../') // Run from parent directory where .env is located
      });

      let stdout = '';
      let stderr = '';

      child.stdout?.on('data', (data) => {
        stdout += data.toString();
      });

      child.stderr?.on('data', (data) => {
        stderr += data.toString();
      });

      child.on('close', (code) => {
        if (code === 0) {
          resolve(stdout);
        } else {
          reject(new Error(`Tool exited with code ${code}. Stderr: ${stderr}`));
        }
      });

      child.on('error', (error) => {
        const errorMessage = error instanceof Error ? error.message : String(error);
        reject(new Error(`Failed to execute tool: ${errorMessage}`));
      });

      // Handle timeout
      setTimeout(() => {
        child.kill('SIGTERM');
        reject(new Error(`Tool execution timeout after ${REQUEST_TIMEOUT}ms`));
      }, REQUEST_TIMEOUT);
    });
  }

  /**
   * Parse the console.table output from the Google Ads tool
   * Convert table format to structured data
   */
  private parseToolOutput(output: string): GoogleTrendsResult[] {
    try {
      // Look for table data between the table borders
      const lines = output.split('\n');
      const dataLines = lines.filter(line => 
        line.includes('│') && 
        line.match(/\d{4}-\d{2}/) && // Contains YYYY-MM pattern
        line.match(/\d+/) && // Contains numbers
        !line.includes('(index)') && // Not header row
        !line.includes('─') // Not border row
      );

      const trendsData: GoogleTrendsResult[] = [];

      for (const line of dataLines) {
        // Extract data from table format: │ 0 │ '2025-06' │ 9900 │
        const match = line.match(/│\s*\d+\s*│\s*'?([^'│]+)'?\s*│\s*(\d+)\s*│/);
        
        if (match) {
          const month = match[1].trim();
          const searches = parseInt(match[2].trim(), 10);
          
          if (month && !isNaN(searches)) {
            trendsData.push({ month, searches });
          }
        }
      }

      // Sort by month (newest first, matching original tool behavior)
      trendsData.sort((a, b) => b.month.localeCompare(a.month));
      
      return trendsData;
      
    } catch (error) {
      console.error('Failed to parse tool output:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`Unable to parse trends data: ${errorMessage}`);
    }
  }

  /**
   * Rate limiting helper - adds delay between API calls
   * @param ms - Milliseconds to wait
   */
  async rateLimitDelay(ms: number = 2000): Promise<void> {
    console.log(`⏸️  Rate limiting delay: ${ms}ms`);
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Batch process multiple keywords with rate limiting
   * @param keywords - Array of keywords to process
   * @param delayMs - Delay between requests (default: 2000ms)
   */
  async batchKeywordTrends(
    keywords: string[], 
    delayMs: number = 2000
  ): Promise<Map<string, GoogleTrendsResult[]>> {
    
    const results = new Map<string, GoogleTrendsResult[]>();
    
    console.log(`🔄 Processing ${keywords.length} keywords with ${delayMs}ms delays`);
    
    for (let i = 0; i < keywords.length; i++) {
      const keyword = keywords[i];
      
      try {
        const trends = await this.keywordTrend(keyword);
        results.set(keyword, trends);
        
        console.log(`✅ [${i+1}/${keywords.length}] Completed: "${keyword}"`);
        
        // Rate limiting (except for last request)
        if (i < keywords.length - 1) {
          await this.rateLimitDelay(delayMs);
        }
        
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error(`❌ [${i+1}/${keywords.length}] Failed: "${keyword}" - ${errorMessage}`);
        results.set(keyword, []); // Empty array for failed requests
      }
    }
    
    return results;
  }

  /**
   * Get basic statistics about trend data
   */
  static analyzeTrends(trends: GoogleTrendsResult[]): {
    totalMonths: number;
    avgSearches: number;
    maxSearches: number;
    minSearches: number;
    recentAvg: number; // Last 3 months
    olderAvg: number;  // Previous 3 months (for momentum calculation)
  } {
    if (trends.length === 0) {
      return {
        totalMonths: 0,
        avgSearches: 0,
        maxSearches: 0,
        minSearches: 0,
        recentAvg: 0,
        olderAvg: 0
      };
    }

    const searches = trends.map(t => t.searches);
    const totalMonths = trends.length;
    const avgSearches = Math.round(searches.reduce((sum, s) => sum + s, 0) / searches.length);
    const maxSearches = Math.max(...searches);
    const minSearches = Math.min(...searches);
    
    // Calculate recent vs older averages for momentum
    const sortedByMonth = [...trends].sort((a, b) => b.month.localeCompare(a.month));
    const recent3 = sortedByMonth.slice(0, 3).map(t => t.searches);
    const older3 = sortedByMonth.slice(3, 6).map(t => t.searches);
    
    const recentAvg = recent3.length > 0 ? Math.round(recent3.reduce((sum, s) => sum + s, 0) / recent3.length) : 0;
    const olderAvg = older3.length > 0 ? Math.round(older3.reduce((sum, s) => sum + s, 0) / older3.length) : 0;

    return {
      totalMonths,
      avgSearches,
      maxSearches,
      minSearches,
      recentAvg,
      olderAvg
    };
  }
}

// Export singleton instance
export const trendsAPI = new TrendsAPI();