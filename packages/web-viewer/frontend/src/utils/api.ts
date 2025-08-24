import axios from 'axios';
import type { AxiosResponse } from 'axios';
import type {
  BookSummary,
  BookRecord,
  ProblemEvaluationResponse,
  BooksResponse,
  BookResponse,
  BookProblemsResponse,
  StatsResponse,
  SearchFilters,
} from '../types';
import { BusinessIdeasError } from '../types';

// ============================================================================
// API Configuration
// ============================================================================

const API_BASE_URL = '/api'; // Proxied through Vite

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000, // 10 second timeout
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || error.message || 'An unknown error occurred';
    const status = error.response?.status;
    const code = error.response?.data?.code || error.code;
    
    throw new BusinessIdeasError(message, status, code);
  }
);

// ============================================================================
// API Functions
// ============================================================================

/**
 * Get all books with summaries (excludes transcriptions)
 * Supports search filtering
 */
export async function getBooks(searchQuery?: string): Promise<BookSummary[]> {
  try {
    const params = searchQuery ? { search: searchQuery } : {};
    const response: AxiosResponse<BooksResponse> = await apiClient.get('/books', { params });
    
    if (!response.data.success) {
      throw new BusinessIdeasError('Failed to fetch books');
    }
    
    return response.data.books;
  } catch (error) {
    if (error instanceof BusinessIdeasError) {
      throw error;
    }
    throw new BusinessIdeasError('Failed to fetch books');
  }
}

/**
 * Get specific book by ID with all details (excludes transcription)
 */
export async function getBook(bookId: string): Promise<BookRecord> {
  try {
    if (!bookId) {
      throw new BusinessIdeasError('Book ID is required', 400);
    }
    
    const response: AxiosResponse<BookResponse> = await apiClient.get(`/books/${bookId}`);
    
    if (!response.data.success) {
      throw new BusinessIdeasError('Failed to fetch book');
    }
    
    return response.data.book;
  } catch (error) {
    if (error instanceof BusinessIdeasError) {
      throw error;
    }
    throw new BusinessIdeasError(`Failed to fetch book: ${bookId}`);
  }
}

/**
 * Get all problems and evaluations for a specific book
 */
export async function getBookProblems(bookId: string): Promise<BookProblemsResponse> {
  try {
    if (!bookId) {
      throw new BusinessIdeasError('Book ID is required', 400);
    }
    
    const response: AxiosResponse<BookProblemsResponse> = await apiClient.get(`/books/${bookId}/problems`);
    
    if (!response.data.success) {
      throw new BusinessIdeasError('Failed to fetch book problems');
    }
    
    return response.data;
  } catch (error) {
    if (error instanceof BusinessIdeasError) {
      throw error;
    }
    throw new BusinessIdeasError(`Failed to fetch problems for book: ${bookId}`);
  }
}

/**
 * Get specific problem with its evaluation
 */
export async function getProblemEvaluation(problemId: string): Promise<ProblemEvaluationResponse> {
  try {
    if (!problemId) {
      throw new BusinessIdeasError('Problem ID is required', 400);
    }
    
    const response: AxiosResponse<ProblemEvaluationResponse> = await apiClient.get(`/problems/${problemId}`);
    
    if (!response.data.success) {
      throw new BusinessIdeasError('Failed to fetch problem evaluation');
    }
    
    return response.data;
  } catch (error) {
    if (error instanceof BusinessIdeasError) {
      throw error;
    }
    throw new BusinessIdeasError(`Failed to fetch problem evaluation: ${problemId}`);
  }
}

/**
 * Get dataset statistics
 */
export async function getStats(): Promise<StatsResponse['stats']> {
  try {
    const response: AxiosResponse<StatsResponse> = await apiClient.get('/books/stats');
    
    if (!response.data.success) {
      throw new BusinessIdeasError('Failed to fetch statistics');
    }
    
    return response.data.stats;
  } catch (error) {
    if (error instanceof BusinessIdeasError) {
      throw error;
    }
    throw new BusinessIdeasError('Failed to fetch statistics');
  }
}

/**
 * Test API health/connectivity
 */
export async function healthCheck(): Promise<{ status: string; timestamp: string }> {
  try {
    const response = await apiClient.get('/health');
    return response.data;
  } catch (error) {
    if (error instanceof BusinessIdeasError) {
      throw error;
    }
    throw new BusinessIdeasError('Health check failed');
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Search books with filters
 */
export async function searchBooks(filters: SearchFilters): Promise<BookSummary[]> {
  const books = await getBooks(filters.query);
  
  // Sort results based on filters
  const sortedBooks = [...books].sort((a, b) => {
    let aValue: any, bValue: any;
    
    switch (filters.sortBy) {
      case 'title':
        aValue = a.title.toLowerCase();
        bValue = b.title.toLowerCase();
        break;
      case 'author':
        aValue = a.author.toLowerCase();
        bValue = b.author.toLowerCase();
        break;
      case 'problemCount':
        aValue = a.problemCount;
        bValue = b.problemCount;
        break;
      case 'evaluatedCount':
        aValue = a.evaluatedCount;
        bValue = b.evaluatedCount;
        break;
      default:
        return 0;
    }
    
    if (aValue < bValue) return filters.sortOrder === 'asc' ? -1 : 1;
    if (aValue > bValue) return filters.sortOrder === 'asc' ? 1 : -1;
    return 0;
  });
  
  return sortedBooks;
}

/**
 * Get score color class based on score value
 */
export function getScoreColor(score: number): 'excellent' | 'good' | 'fair' | 'poor' {
  if (score >= 80) return 'excellent';
  if (score >= 60) return 'good';
  if (score >= 40) return 'fair';
  return 'poor';
}

/**
 * Format trend momentum as percentage with proper sign
 */
export function formatTrendMomentum(momentum: number): string {
  const sign = momentum > 0 ? '+' : '';
  return `${sign}${momentum.toFixed(1)}%`;
}

/**
 * Get evaluation status from trend evaluation
 */
export function getEvaluationStatus(evaluation?: any): 'pending' | 'completed' | 'failed' {
  if (!evaluation) return 'pending';
  
  if (evaluation.evaluation_result?.failed) return 'failed';
  if (evaluation.evaluation_result?.trend_score) return 'completed';
  
  return 'pending';
}

/**
 * Format search volume numbers for display
 */
export function formatSearchVolume(volume: number): string {
  if (volume >= 1000000) {
    return `${(volume / 1000000).toFixed(1)}M`;
  }
  if (volume >= 1000) {
    return `${(volume / 1000).toFixed(1)}K`;
  }
  return volume.toString();
}

/**
 * Format month string for chart labels
 */
export function formatMonthLabel(monthString: string): string {
  const date = new Date(monthString + '-01');
  return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

/**
 * Calculate completion percentage for a book
 */
export function getBookCompletionPercentage(book: BookSummary): number {
  if (book.problemCount === 0) return 0;
  return Math.round((book.evaluatedCount / book.problemCount) * 100);
}

/**
 * Get severity stars for display
 */
export function getSeverityStars(severity: number): string {
  return '⭐'.repeat(Math.min(severity, 5));
}

/**
 * Debounce function for search input
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(null, args), wait);
  };
}

// ============================================================================
// Export all functions
// ============================================================================

export default {
  getBooks,
  getBook,
  getBookProblems,
  getProblemEvaluation,
  getStats,
  healthCheck,
  searchBooks,
  getScoreColor,
  formatTrendMomentum,
  getEvaluationStatus,
  formatSearchVolume,
  formatMonthLabel,
  getBookCompletionPercentage,
  getSeverityStars,
  debounce,
};