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
      message: 'Failed to load problems data'
    });
  }
};

// GET /api/problems/:problemId - Return specific problem with trend evaluation
router.get('/:problemId', ensureDataLoaded, async (req, res) => {
  try {
    const { problemId } = req.params;
    
    if (!problemId) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Problem ID is required'
      });
    }
    
    const problemEvaluation = parser.getProblemEvaluation(problemId);
    
    if (!problemEvaluation) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Problem not found'
      });
    }
    
    // Extract evaluation details for easier frontend consumption
    const evaluation = problemEvaluation.evaluation;
    let evaluationStatus = 'pending';
    let trendScore = null;
    let opportunityAssessment = null;
    let conversationLog = null;
    let hasError = false;
    let errorMessage = null;

    if (evaluation) {
      if (evaluation.evaluation_result) {
        if (evaluation.evaluation_result.failed) {
          evaluationStatus = 'failed';
          hasError = true;
          errorMessage = evaluation.evaluation_result.error || 'Evaluation failed';
        } else {
          evaluationStatus = 'completed';
          trendScore = evaluation.evaluation_result.trend_score;
          opportunityAssessment = evaluation.evaluation_result.opportunity_assessment;
          conversationLog = evaluation.evaluation_result.conversation_log;
        }
      }
    }
    
    res.json({
      success: true,
      problem: problemEvaluation.problem,
      book: problemEvaluation.book,
      evaluation: {
        status: evaluationStatus,
        hasError: hasError,
        errorMessage: errorMessage,
        trendScore: trendScore,
        opportunityAssessment: opportunityAssessment,
        conversationLog: conversationLog,
        rawEvaluation: evaluation, // Include raw data for debugging/detailed view
        timestamp: evaluation?.processing_timestamp
      }
    });
  } catch (error) {
    console.error('Error getting problem evaluation:', error);
    res.status(500).json({ 
      error: 'Internal Server Error',
      message: 'Failed to retrieve problem evaluation'
    });
  }
});

// GET /api/problems - Return all problems with basic info (for potential future use)
router.get('/', ensureDataLoaded, async (req, res) => {
  try {
    const summaries = parser.getBookSummaries();
    const allProblems = [];
    
    // Get all books to extract problems
    for (const summary of summaries) {
      const book = parser.getBook(summary.id);
      if (book && book.raw_problems && book.raw_problems.problems) {
        book.raw_problems.problems.forEach(problem => {
          // Find corresponding evaluation
          const evaluation = book.trend_evaluations?.find(e => e.problem_id === problem.id);
          let status = 'pending';
          
          if (evaluation) {
            if (evaluation.evaluation_result?.failed) {
              status = 'failed';
            } else if (evaluation.evaluation_result?.trend_score) {
              status = 'completed';
            }
          }
          
          allProblems.push({
            id: problem.id,
            description: problem.description,
            severity: problem.severity,
            status: status,
            book: {
              id: book.id,
              title: book.title,
              author: book.author
            }
          });
        });
      }
    }
    
    res.json({
      success: true,
      count: allProblems.length,
      problems: allProblems
    });
  } catch (error) {
    console.error('Error getting all problems:', error);
    res.status(500).json({ 
      error: 'Internal Server Error',
      message: 'Failed to retrieve problems'
    });
  }
});

module.exports = router;