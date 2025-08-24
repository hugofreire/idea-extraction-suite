const fs = require('fs');
const path = require('path');

class JSONLParser {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = null;
  }

  /**
   * Load and parse JSONL data from file
   * @returns {Promise<Array>} Array of book records
   */
  async loadData() {
    try {
      if (this.data) {
        return this.data; // Return cached data if already loaded
      }

      const content = fs.readFileSync(this.filePath, 'utf8');
      const lines = content.trim().split('\n').filter(line => line.trim());
      
      this.data = lines.map(line => {
        try {
          return JSON.parse(line);
        } catch (err) {
          console.error('Error parsing JSON line:', err.message);
          return null;
        }
      }).filter(item => item !== null);

      console.log(`✅ Loaded ${this.data.length} book records from JSONL`);
      return this.data;
    } catch (error) {
      console.error('Error loading JSONL data:', error.message);
      throw new Error(`Failed to load JSONL data: ${error.message}`);
    }
  }

  /**
   * Get book summaries for list view (excluding transcriptions)
   * @returns {Array} Array of BookSummary objects
   */
  getBookSummaries() {
    if (!this.data) {
      throw new Error('Data not loaded. Call loadData() first.');
    }

    return this.data.map(book => {
      const problemCount = book.raw_problems?.problems?.length || 0;
      const evaluatedCount = book.trend_evaluations?.filter(e => 
        e.evaluation_result && !e.evaluation_result.failed
      ).length || 0;
      const pendingCount = problemCount - evaluatedCount;

      return {
        id: book.id,
        title: book.title,
        author: book.author,
        problemCount,
        evaluatedCount,
        pendingCount: Math.max(0, pendingCount) // Ensure non-negative
      };
    });
  }

  /**
   * Get full book details by ID
   * @param {string} id Book ID
   * @returns {Object|null} Full book record or null if not found
   */
  getBook(id) {
    if (!this.data) {
      throw new Error('Data not loaded. Call loadData() first.');
    }

    const book = this.data.find(book => book.id === id);
    if (!book) {
      return null;
    }

    // Return book without transcription for API efficiency
    const { transcription, ...bookWithoutTranscription } = book;
    return bookWithoutTranscription;
  }

  /**
   * Get full book details with transcription by ID (for special cases)
   * @param {string} id Book ID
   * @returns {Object|null} Full book record with transcription or null if not found
   */
  getFullBook(id) {
    if (!this.data) {
      throw new Error('Data not loaded. Call loadData() first.');
    }

    return this.data.find(book => book.id === id) || null;
  }

  /**
   * Get problem with its evaluation by problem ID
   * @param {string} problemId Problem ID
   * @returns {Object|null} Object with problem, evaluation, and book context
   */
  getProblemEvaluation(problemId) {
    if (!this.data) {
      throw new Error('Data not loaded. Call loadData() first.');
    }

    for (const book of this.data) {
      // Find the problem in raw_problems
      const problem = book.raw_problems?.problems?.find(p => p.id === problemId);
      
      if (problem) {
        // Find corresponding evaluation
        const evaluation = book.trend_evaluations?.find(e => e.problem_id === problemId);
        
        return {
          problem,
          evaluation: evaluation || null,
          book: {
            id: book.id,
            title: book.title,
            author: book.author
          }
        };
      }
    }
    
    return null;
  }

  /**
   * Get all problems and evaluations for a specific book
   * @param {string} bookId Book ID
   * @returns {Object|null} Object with problems array and evaluations array
   */
  getBookProblems(bookId) {
    if (!this.data) {
      throw new Error('Data not loaded. Call loadData() first.');
    }

    const book = this.data.find(b => b.id === bookId);
    if (!book) {
      return null;
    }

    return {
      problems: book.raw_problems?.problems || [],
      evaluations: book.trend_evaluations || [],
      book: {
        id: book.id,
        title: book.title,
        author: book.author,
        raw_problems: book.raw_problems // Include cost metadata
      }
    };
  }

  /**
   * Search books by title, author, or problem descriptions
   * @param {string} searchTerm Search term
   * @returns {Array} Array of matching book summaries
   */
  searchBooks(searchTerm) {
    if (!this.data || !searchTerm) {
      return this.getBookSummaries();
    }

    const term = searchTerm.toLowerCase();
    const filteredBooks = this.data.filter(book => {
      // Search in title and author
      const titleMatch = book.title?.toLowerCase().includes(term);
      const authorMatch = book.author?.toLowerCase().includes(term);
      
      // Search in problem descriptions
      const problemMatch = book.raw_problems?.problems?.some(problem => 
        problem.description?.toLowerCase().includes(term)
      );

      return titleMatch || authorMatch || problemMatch;
    });

    // Convert to summaries format
    return filteredBooks.map(book => {
      const problemCount = book.raw_problems?.problems?.length || 0;
      const evaluatedCount = book.trend_evaluations?.filter(e => 
        e.evaluation_result && !e.evaluation_result.failed
      ).length || 0;
      const pendingCount = problemCount - evaluatedCount;

      return {
        id: book.id,
        title: book.title,
        author: book.author,
        problemCount,
        evaluatedCount,
        pendingCount: Math.max(0, pendingCount)
      };
    });
  }

  /**
   * Get statistics about the dataset
   * @returns {Object} Dataset statistics
   */
  getStats() {
    if (!this.data) {
      throw new Error('Data not loaded. Call loadData() first.');
    }

    const totalBooks = this.data.length;
    const totalProblems = this.data.reduce((sum, book) => 
      sum + (book.raw_problems?.problems?.length || 0), 0
    );
    const totalEvaluations = this.data.reduce((sum, book) => 
      sum + (book.trend_evaluations?.length || 0), 0
    );
    const successfulEvaluations = this.data.reduce((sum, book) => 
      sum + (book.trend_evaluations?.filter(e => !e.evaluation_result?.failed).length || 0), 0
    );

    return {
      totalBooks,
      totalProblems,
      totalEvaluations,
      successfulEvaluations,
      failedEvaluations: totalEvaluations - successfulEvaluations,
      successRate: totalEvaluations > 0 ? (successfulEvaluations / totalEvaluations * 100).toFixed(1) + '%' : '0%'
    };
  }
}

module.exports = JSONLParser;