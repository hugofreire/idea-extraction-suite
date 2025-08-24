import { config as loadEnv } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

// Load .env file from monorepo root
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const envPath = resolve(__dirname, '../../../../.env');
loadEnv({ path: envPath });

/**
 * Secure configuration module - reads from environment variables
 * Replaces hardcoded constants with environment-based configuration
 * Provides clear error messages for missing required variables
 */

export interface Config {
  GEMINI_API_KEY: string;
  REDIS_URL: string;
  SIMILARITY_THRESHOLD: number;
  CHUNK_MAX_CHARS: number;
  OVERLAP_CHARS: number;
  TRENDS_TOOL_PATH: string;
  REQUEST_TIMEOUT: number;
  DEFAULT_GEO_TARGET: string;
}

function getRequiredEnvVar(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${key}\n` +
      `Please check your .env file or set ${key} in your environment.\n` +
      `See .env.example for required variables.`
    );
  }
  return value;
}

function getOptionalEnvVar(key: string, defaultValue: string): string {
  return process.env[key] || defaultValue;
}

function getOptionalEnvNumber(key: string, defaultValue: number): number {
  const value = process.env[key];
  if (!value) return defaultValue;
  
  const parsed = Number(value);
  if (isNaN(parsed)) {
    throw new Error(`Environment variable ${key} must be a valid number, got: ${value}`);
  }
  return parsed;
}

// Load and validate configuration
function loadConfig(): Config {
  return {
    // Required environment variables
    GEMINI_API_KEY: getRequiredEnvVar('GEMINI_API_KEY'),
    
    // Optional with defaults (matching current hardcoded values)
    REDIS_URL: getOptionalEnvVar('REDIS_URL', 'redis://localhost:6379'),
    SIMILARITY_THRESHOLD: getOptionalEnvNumber('SIMILARITY_THRESHOLD', 0.85),
    CHUNK_MAX_CHARS: getOptionalEnvNumber('CHUNK_MAX_CHARS', 2000),
    OVERLAP_CHARS: getOptionalEnvNumber('OVERLAP_CHARS', 200),
    TRENDS_TOOL_PATH: getOptionalEnvVar('TRENDS_TOOL_PATH', '../tools/google-ads/google-ads-trends.js'),
    REQUEST_TIMEOUT: getOptionalEnvNumber('REQUEST_TIMEOUT', 30000),
    DEFAULT_GEO_TARGET: getOptionalEnvVar('DEFAULT_GEO_TARGET', '2840'),
  };
}

// Export singleton config instance
export const config: Config = loadConfig();

// Export individual values for easy migration from hardcoded constants
export const {
  GEMINI_API_KEY,
  REDIS_URL,
  SIMILARITY_THRESHOLD,
  CHUNK_MAX_CHARS,
  OVERLAP_CHARS,
  TRENDS_TOOL_PATH,
  REQUEST_TIMEOUT,
  DEFAULT_GEO_TARGET,
} = config;