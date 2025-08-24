/**
 * Rate Limiter Utility
 * Pluggable timing wrapper for different environments (production vs testing)
 * Extracted from react-engine.ts for better testability and flexibility
 */

/**
 * Rate limiter interface for dependency injection
 */
export interface RateLimiter {
  wait(ms: number): Promise<void>;
}

/**
 * Default production rate limiter using setTimeout
 */
export class ProductionRateLimiter implements RateLimiter {
  async wait(ms: number): Promise<void> {
    console.log(`⏸️  Rate limiting: ${ms}ms`);
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * Instant rate limiter for testing (no delays)
 */
export class TestRateLimiter implements RateLimiter {
  async wait(ms: number): Promise<void> {
    console.log(`🧪 Test mode: skipping ${ms}ms rate limit`);
    return Promise.resolve();
  }
}

/**
 * Configurable rate limiter with multiplier for different environments
 */
export class ConfigurableRateLimiter implements RateLimiter {
  private multiplier: number;

  constructor(multiplier: number = 1.0) {
    this.multiplier = multiplier;
  }

  async wait(ms: number): Promise<void> {
    const adjustedMs = Math.round(ms * this.multiplier);
    console.log(`⏸️  Rate limiting: ${adjustedMs}ms (${ms}ms × ${this.multiplier})`);
    return new Promise(resolve => setTimeout(resolve, adjustedMs));
  }

  setMultiplier(multiplier: number): void {
    this.multiplier = multiplier;
  }
}

/**
 * Rate Limiter Factory
 * Creates appropriate rate limiter based on environment
 */
export class RateLimiterFactory {
  
  /**
   * Create rate limiter based on environment or configuration
   * @param type - Type of rate limiter to create
   * @param config - Optional configuration
   * @returns RateLimiter - Configured rate limiter instance
   */
  static create(
    type: 'production' | 'test' | 'configurable' = 'production', 
    config?: { multiplier?: number }
  ): RateLimiter {
    switch (type) {
      case 'test':
        return new TestRateLimiter();
      case 'configurable':
        return new ConfigurableRateLimiter(config?.multiplier || 1.0);
      case 'production':
      default:
        return new ProductionRateLimiter();
    }
  }

  /**
   * Create rate limiter from environment variable
   * @returns RateLimiter - Environment-appropriate rate limiter
   */
  static fromEnvironment(): RateLimiter {
    const env = process.env.NODE_ENV;
    
    if (env === 'test' || env === 'testing') {
      return new TestRateLimiter();
    } else if (env === 'development') {
      return new ConfigurableRateLimiter(0.5); // 50% speed in development
    } else {
      return new ProductionRateLimiter();
    }
  }
}

/**
 * Enhanced Rate Limiter with statistics
 */
export class StatisticalRateLimiter implements RateLimiter {
  private totalWaits: number = 0;
  private totalWaitTime: number = 0;
  private underlying: RateLimiter;

  constructor(underlying: RateLimiter = new ProductionRateLimiter()) {
    this.underlying = underlying;
  }

  async wait(ms: number): Promise<void> {
    this.totalWaits++;
    this.totalWaitTime += ms;
    return this.underlying.wait(ms);
  }

  getStats(): { totalWaits: number; totalWaitTime: number; averageWait: number } {
    return {
      totalWaits: this.totalWaits,
      totalWaitTime: this.totalWaitTime,
      averageWait: this.totalWaits > 0 ? this.totalWaitTime / this.totalWaits : 0
    };
  }

  resetStats(): void {
    this.totalWaits = 0;
    this.totalWaitTime = 0;
  }
}

// Export default instance for easy use
export const rateLimiter: RateLimiter = RateLimiterFactory.fromEnvironment();