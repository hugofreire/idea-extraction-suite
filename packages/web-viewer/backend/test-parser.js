const JSONLParser = require('./utils/jsonl-parser');
const path = require('path');

async function testParser() {
  console.log('🧪 Testing JSONL Parser...\n');

  // Initialize parser with sample data
  const dataPath = path.join(__dirname, '../../sample-dataset/books-transcriptions.jsonl');
  const parser = new JSONLParser(dataPath);

  try {
    // Test 1: Load data
    console.log('1️⃣  Testing data loading...');
    await parser.loadData();
    console.log('✅ Data loaded successfully\n');

    // Test 2: Get book summaries
    console.log('2️⃣  Testing book summaries...');
    const summaries = parser.getBookSummaries();
    console.log(`📚 Found ${summaries.length} books:`);
    summaries.forEach(book => {
      console.log(`   - "${book.title}" by ${book.author}`);
      console.log(`     📊 ${book.problemCount} problems, ${book.evaluatedCount} evaluated, ${book.pendingCount} pending`);
    });
    console.log('✅ Book summaries working\n');

    // Test 3: Get specific book
    console.log('3️⃣  Testing get specific book...');
    const firstBookId = summaries[0].id;
    const bookDetail = parser.getBook(firstBookId);
    console.log(`📖 Retrieved book: "${bookDetail.title}"`);
    console.log(`   Problems: ${bookDetail.raw_problems?.problems?.length || 0}`);
    console.log(`   Evaluations: ${bookDetail.trend_evaluations?.length || 0}`);
    console.log('✅ Get book working\n');

    // Test 4: Get problem evaluation
    console.log('4️⃣  Testing problem evaluation...');
    const firstProblem = bookDetail.raw_problems?.problems?.[0];
    if (firstProblem) {
      const problemEval = parser.getProblemEvaluation(firstProblem.id);
      if (problemEval) {
        console.log(`🎯 Problem: "${problemEval.problem.description}"`);
        console.log(`   From book: "${problemEval.book.title}"`);
        console.log(`   Has evaluation: ${problemEval.evaluation ? 'Yes' : 'No'}`);
        if (problemEval.evaluation) {
          const hasScore = problemEval.evaluation.evaluation_result?.trend_score;
          console.log(`   Score: ${hasScore ? problemEval.evaluation.evaluation_result.trend_score.overall_score + '/100' : 'Failed'}`);
        }
      }
    }
    console.log('✅ Problem evaluation working\n');

    // Test 5: Search functionality
    console.log('5️⃣  Testing search functionality...');
    const searchResults = parser.searchBooks('email');
    console.log(`🔍 Search for "email" found ${searchResults.length} books`);
    searchResults.forEach(book => {
      console.log(`   - "${book.title}" by ${book.author}`);
    });
    console.log('✅ Search working\n');

    // Test 6: Statistics
    console.log('6️⃣  Testing statistics...');
    const stats = parser.getStats();
    console.log('📊 Dataset Statistics:');
    console.log(`   📚 Total Books: ${stats.totalBooks}`);
    console.log(`   🎯 Total Problems: ${stats.totalProblems}`);
    console.log(`   📈 Total Evaluations: ${stats.totalEvaluations}`);
    console.log(`   ✅ Successful: ${stats.successfulEvaluations}`);
    console.log(`   ❌ Failed: ${stats.failedEvaluations}`);
    console.log(`   📊 Success Rate: ${stats.successRate}`);
    console.log('✅ Statistics working\n');

    console.log('🎉 All tests passed! JSONL Parser is ready for use.\n');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  testParser();
}

module.exports = testParser;