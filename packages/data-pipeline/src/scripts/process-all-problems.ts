import { ReActAgent } from '../core/react-engine';
import { readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { readJsonl, writeJsonl, BookRecord } from '@idea-extraction/shared';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// BookRecord interface now imported from shared types

/**
 * Process all problems from JSONL file through the ReAct engine
 * Add trend evaluations with conversation logs back to each record
 * 
 * Usage: npx tsx process-all-problems.ts [file] [title]
 * @param file - JSONL file to process (default: books-transcriptions.jsonl)
 * @param title - Book title to start from (default: process all from beginning)
 */
async function processAllProblems(inputFilePath?: string, startFromTitle?: string) {
  const inputFile = inputFilePath 
    ? path.resolve(inputFilePath)
    : path.join(__dirname, '../../data/datasets/books-transcriptions.jsonl');
  const outputFile = inputFile; // Overwrite same file
  
  console.log(`🚀 Processing problems from: ${inputFile}`);
  if (startFromTitle) {
    console.log(`📍 Starting from book: "${startFromTitle}"`);
  }
  console.log();
  
  try {
    // Read the JSONL file
    const allRecords: BookRecord[] = readJsonl<BookRecord>(inputFile);
    
    // Filter records based on startFromTitle
    let records = allRecords;
    let startIndex = 0;
    
    if (startFromTitle) {
      startIndex = allRecords.findIndex(record => 
        record.title.toLowerCase().includes(startFromTitle.toLowerCase())
      );
      
      if (startIndex === -1) {
        console.error(`❌ Book with title "${startFromTitle}" not found!`);
        console.log(`📚 Available books:`);
        allRecords.forEach((record, index) => {
          console.log(`   ${index + 1}. "${record.title}" by ${record.author}`);
        });
        process.exit(1);
      }
      
      records = allRecords.slice(startIndex);
      console.log(`📚 Found ${allRecords.length} total books, processing ${records.length} from "${records[0].title}"`);
    } else {
      console.log(`📚 Found ${records.length} book records to process`);
    }
    
    // Count total problems
    const totalProblems = records.reduce((sum, record) => sum + record.raw_problems.problems.length, 0);
    console.log(`🎯 Total problems to evaluate: ${totalProblems}\n`);
    
    const processedRecords: BookRecord[] = [];
    let currentProblemNumber = 0;
    
    // Process each book record
    for (const record of records) {
      console.log(`\n📖 Processing book: "${record.title}" by ${record.author}`);
      console.log(`   Problems in this book: ${record.raw_problems.problems.length}`);
      
      const trendEvaluations = [];
      
      // Process each problem in the book
      for (const problem of record.raw_problems.problems) {
        currentProblemNumber++;
        
        console.log(`\n🔍 [${currentProblemNumber}/${totalProblems}] Evaluating: "${problem.description}"`);
        console.log(`   Problem ID: ${problem.id}`);
        console.log(`   Severity: ${problem.severity}/5`);
        
        try {
          // Create ReAct agent for this problem
          const agent = new ReActAgent(problem.id, problem.description, {
            max_iterations: 5, // Allow more iterations if needed
            max_api_calls: 10,
            timeout_ms: 120000, // 2 minutes per problem
            rate_limit_ms: 1500 // 1.5 second delays
          });
          
          console.log(`   🤖 Starting ReAct evaluation...`);
          
          // Execute the complete ReAct loop
          const evaluationResult = await agent.execute();
          
          console.log(`   ✅ Evaluation completed successfully!`);
          console.log(`   📊 Score: ${evaluationResult.trend_score.overall_score}/100`);
          console.log(`   💼 Business Potential: ${evaluationResult.opportunity_assessment.business_potential}`);
          console.log(`   ⏱️  Processing Time: ${evaluationResult.processing_metadata.processing_time_ms}ms`);
          console.log(`   🔄 Iterations: ${evaluationResult.processing_metadata.total_iterations}`);
          console.log(`   📞 API Calls: ${evaluationResult.processing_metadata.total_api_calls}`);
          
          // Add to trend evaluations
          trendEvaluations.push({
            problem_id: problem.id,
            problem_description: problem.description,
            evaluation_result: evaluationResult,
            processing_timestamp: new Date().toISOString()
          });
          
          // Rate limiting between problems
          if (currentProblemNumber < totalProblems) {
            console.log(`   ⏸️  Rate limiting 3 seconds before next problem...`);
            await new Promise(resolve => setTimeout(resolve, 3000));
          }
          
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : String(error);
          console.error(`   ❌ Failed to evaluate problem: ${errorMessage}`);
          
          // Add failed evaluation record
          trendEvaluations.push({
            problem_id: problem.id,
            problem_description: problem.description,
            evaluation_result: {
              error: errorMessage,
              failed: true,
              timestamp: new Date().toISOString()
            },
            processing_timestamp: new Date().toISOString()
          });
        }
      }
      
      // Add trend evaluations to the record
      const updatedRecord: BookRecord = {
        ...record,
        trend_evaluations: trendEvaluations
      };
      
      processedRecords.push(updatedRecord);
      
      console.log(`\n✅ Book "${record.title}" completed: ${trendEvaluations.length} evaluations`);
    }
    
    // Merge processed records back with original records (if we started from middle)
    let finalRecords = processedRecords;
    if (startIndex > 0) {
      const unchangedRecords = allRecords.slice(0, startIndex);
      finalRecords = [...unchangedRecords, ...processedRecords];
      console.log(`\n🔄 Merging ${unchangedRecords.length} unchanged + ${processedRecords.length} processed records`);
    }
    
    // Write updated records back to JSONL file
    console.log(`\n💾 Saving updated records to ${outputFile}...`);
    
    writeJsonl(outputFile, finalRecords);
    
    // Generate summary statistics
    const successfulEvaluations = processedRecords.reduce((sum, record) => 
      sum + (record.trend_evaluations?.filter(evaluation => !evaluation.evaluation_result.failed).length || 0), 0
    );
    
    const failedEvaluations = processedRecords.reduce((sum, record) => 
      sum + (record.trend_evaluations?.filter(evaluation => evaluation.evaluation_result.failed).length || 0), 0
    );
    
    console.log(`\n🎉 PROCESSING COMPLETE!`);
    console.log(`📊 SUMMARY STATISTICS:`);
    console.log(`   📚 Books Processed: ${processedRecords.length}`);
    console.log(`   🎯 Total Problems: ${totalProblems}`);
    console.log(`   ✅ Successful Evaluations: ${successfulEvaluations}`);
    console.log(`   ❌ Failed Evaluations: ${failedEvaluations}`);
    console.log(`   📈 Success Rate: ${Math.round((successfulEvaluations / totalProblems) * 100)}%`);
    console.log(`   💾 Updated file: ${outputFile}`);
    
    // Show sample results
    console.log(`\n📋 SAMPLE EVALUATION RESULTS:`);
    for (const record of processedRecords.slice(0, 2)) {
      const successful = record.trend_evaluations?.filter(evaluation => !evaluation.evaluation_result.failed) || [];
      if (successful.length > 0) {
        const sample = successful[0];
        console.log(`\n📖 "${record.title}":`);
        console.log(`   Problem: "${sample.problem_description}"`);
        if (!sample.evaluation_result.failed) {
          console.log(`   Score: ${sample.evaluation_result.trend_score.overall_score}/100`);
          console.log(`   Potential: ${sample.evaluation_result.opportunity_assessment.business_potential}`);
          console.log(`   Conversation Log Entries: ${sample.evaluation_result.conversation_log.length}`);
        }
      }
    }
    
  } catch (error) {
    console.error('❌ Processing failed:', error);
    process.exit(1);
  }
}

// Parse command line arguments
const args = process.argv.slice(2);
const inputFile = args[0]; // Optional: file path
const startFromTitle = args[1]; // Optional: book title to start from

// Show usage if --help
if (args.includes('--help') || args.includes('-h')) {
  console.log(`
📊 Business Problems Trend Evaluation Pipeline

Usage:
  npx tsx process-all-problems.ts [file] [title]

Arguments:
  file   - JSONL file to process (default: books-transcriptions.jsonl)
  title  - Book title to start from (default: process all from beginning)

Examples:
  npx tsx process-all-problems.ts
  npx tsx process-all-problems.ts my-books.jsonl
  npx tsx process-all-problems.ts books.jsonl "Remote Work"
  npx tsx process-all-problems.ts ../data/books.jsonl "Time Management"

Options:
  --help, -h  Show this help message
  `);
  process.exit(0);
}

// Run the processing
console.log('🧪 Starting batch processing of business problems...\n');
processAllProblems(inputFile, startFromTitle);