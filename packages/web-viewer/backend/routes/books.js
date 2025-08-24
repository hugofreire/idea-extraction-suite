const express = require('express');
const JSONLParser = require('../utils/jsonl-parser');
const path = require('path');

const router = express.Router();

// Initialize parser with data path from environment or default  
const dataPath = process.env.JSONL_DATA_PATH || 
  path.join(__dirname, '../../../../data/datasets/books-transcriptions.jsonl');


const parser = new JSONLParser(dataPath);

// Middleware to ensure data is loaded
const ensureDataLoaded = async (req, res, next) => {
  try {
    if (!parser.data) {
      await parser.loadData();
    }
    next();
  } catch (error) {
    console.error('Error loading JSONL data:', error);
    res.status(500).json({ 
      error: 'Data Loading Error',
      message: 'Failed to load books data'
    });
  }
};

// GET /api/books - Return all books with summaries (exclude transcriptions)
router.get('/', ensureDataLoaded, async (req, res) => {
  try {
    const { search } = req.query;
    
    let books;
    if (search) {
      books = parser.searchBooks(search);
    } else {
      books = parser.getBookSummaries();
    }
    
    res.json({
      success: true,
      count: books.length,
      books: books
    });
  } catch (error) {
    console.error('Error getting books:', error);
    res.status(500).json({ 
      error: 'Internal Server Error',
      message: 'Failed to retrieve books'
    });
  }
});

// GET /api/books/stats - Return dataset statistics
router.get('/stats', ensureDataLoaded, async (req, res) => {
  try {
    const stats = parser.getStats();
    res.json({
      success: true,
      stats: stats
    });
  } catch (error) {
    console.error('Error getting stats:', error);
    res.status(500).json({ 
      error: 'Internal Server Error',
      message: 'Failed to retrieve statistics'
    });
  }
});

// GET /api/books/:id - Return specific book with all details (exclude transcription)
router.get('/:id', ensureDataLoaded, async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Book ID is required'
      });
    }
    
    const book = parser.getBook(id);
    
    if (!book) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Book not found'
      });
    }
    
    res.json({
      success: true,
      book: book
    });
  } catch (error) {
    console.error('Error getting book:', error);
    res.status(500).json({ 
      error: 'Internal Server Error',
      message: 'Failed to retrieve book'
    });
  }
});

// GET /api/books/:id/problems - Return all problems and evaluations for a book
router.get('/:id/problems', ensureDataLoaded, async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Book ID is required'
      });
    }
    
    const bookProblems = parser.getBookProblems(id);
    
    if (!bookProblems) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Book not found'
      });
    }
    
    res.json({
      success: true,
      book: bookProblems.book,
      problemCount: bookProblems.problems.length,
      evaluationCount: bookProblems.evaluations.length,
      problems: bookProblems.problems,
      evaluations: bookProblems.evaluations
    });
  } catch (error) {
    console.error('Error getting book problems:', error);
    res.status(500).json({ 
      error: 'Internal Server Error',
      message: 'Failed to retrieve book problems'
    });
  }
});

module.exports = router;