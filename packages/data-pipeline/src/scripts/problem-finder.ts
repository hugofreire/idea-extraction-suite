import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import { createClient, RedisClientType } from 'redis';
import { GoogleGenAI } from '@google/genai';
import { GeminiCostCalculator, CostBreakdown, readJsonl, writeJsonl, Problem, RawProblems, BookTranscription, ProblemSchema, RawProblemsSchema, BookTranscriptionSchema } from '@idea-extraction/shared';
import { GEMINI_API_KEY, REDIS_URL, SIMILARITY_THRESHOLD, CHUNK_MAX_CHARS, OVERLAP_CHARS } from '../utils/config';

// Initialize Gemini client with secure configuration
const client = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

// Schemas and types now imported from shared module

// Redis client setup
let redisClient: RedisClientType;

// Initialize Redis connection
async function initRedis(): Promise<void> {
  redisClient = createClient({ url: REDIS_URL });
  
  redisClient.on('error', (err) => {
    console.error('Redis Client Error:', err);
  });
  
  redisClient.on('connect', () => {
    console.log('✅ Connected to Redis');
  });
  
  await redisClient.connect();
}

// Generate embedding using Gemini
async function generateEmbedding(text: string): Promise<number[]> {
  try {
    console.log(`🧮 Generating embedding for text: "${text.substring(0, 50)}..."`);
    
    const response = await client.models.embedContent({
      model: 'models/text-embedding-004',
      contents: [{ parts: [{ text }] }]
    });
    
    if (!response.embeddings?.[0]?.values) {
      throw new Error('No embedding returned from Gemini API');
    }
    
    return response.embeddings[0].values;
  } catch (error) {
    console.error('Error generating embedding:', error);
    throw error;
  }
}

// Calculate cosine similarity between two vectors
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Vectors must have the same length');
  }
  
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  
  normA = Math.sqrt(normA);
  normB = Math.sqrt(normB);
  
  if (normA === 0 || normB === 0) {
    return 0;
  }
  
  return dotProduct / (normA * normB);
}

// Check if problem is duplicate using embeddings
async function isDuplicateProblem(
  newProblem: string, 
  existingProblems: Problem[]
): Promise<{ isDuplicate: boolean; similarity?: number; duplicateId?: string; cacheHits: number; cacheMisses: number }> {
  let cacheHits = 0;
  let cacheMisses = 0;
  
  // Generate embedding for new problem
  const problemHash = Buffer.from(newProblem).toString('base64');
  const cacheKey = `embedding:${problemHash}`;
  
  let newEmbedding: number[];
  const cachedEmbedding = await redisClient.get(cacheKey);
  
  if (cachedEmbedding) {
    newEmbedding = JSON.parse(cachedEmbedding);
    cacheHits++;
    console.log('📄 Cache hit for new problem embedding');
  } else {
    newEmbedding = await generateEmbedding(newProblem);
    await redisClient.setEx(cacheKey, 3600, JSON.stringify(newEmbedding)); // 1 hour TTL
    cacheMisses++;
    console.log('🚫 Cache miss for new problem embedding');
  }
  
  // Check against existing problems
  for (const existingProblem of existingProblems) {
    const existingHash = Buffer.from(existingProblem.description).toString('base64');
    const existingCacheKey = `embedding:${existingHash}`;
    
    let existingEmbedding: number[];
    const cachedExisting = await redisClient.get(existingCacheKey);
    
    if (cachedExisting) {
      existingEmbedding = JSON.parse(cachedExisting);
      cacheHits++;
    } else {
      existingEmbedding = await generateEmbedding(existingProblem.description);
      await redisClient.setEx(existingCacheKey, 3600, JSON.stringify(existingEmbedding));
      cacheMisses++;
    }
    
    const similarity = cosineSimilarity(newEmbedding, existingEmbedding);
    console.log(`🔍 Similarity with "${existingProblem.description.substring(0, 30)}...": ${similarity.toFixed(3)}`);
    
    if (similarity >= SIMILARITY_THRESHOLD) {
      return {
        isDuplicate: true,
        similarity,
        duplicateId: existingProblem.id,
        cacheHits,
        cacheMisses
      };
    }
  }
  
  return { isDuplicate: false, cacheHits, cacheMisses };
}

// Problem extraction prompt template
const PROBLEM_EXTRACTION_PROMPT = `You are a business problem extraction specialist. Analyze the given book transcription and identify concrete, actionable business problems, pain points, challenges, and unmet needs.

Focus on:
- Explicit problem statements ("The main issue with X is...")  
- Pain points in workflows or processes
- Repeated complaints or frustrations
- Gaps in existing solutions
- "I wish there was..." type statements
- Common struggles mentioned across multiple contexts
- Inefficiencies and bottlenecks
- Unmet needs that could be solved with products/services

Extract 5-15 problems maximum. Be specific and actionable. Each problem should be something that could potentially be solved with a business solution (app, service, product, etc.).

For each problem, provide:
1. Description (concise problem statement)
2. Severity (1-5, where 5 is most impactful)
3. Frequency indicators (words/phrases that suggest this is common)
4. Context snippet (50-100 chars from original text)
5. Potential keywords (3-5 search terms people might use)

Return valid JSON matching this format:
{
  "problems": [
    {
      "description": "Clear problem statement",
      "severity": 3,
      "frequency_indicators": ["always", "every day", "constantly"],
      "context_snippet": "exact quote from text showing problem",
      "potential_keywords": ["keyword1", "keyword2", "keyword3"]
    }
  ],
  "extraction_confidence": 0.85
}

Book transcription to analyze:
`;

// Extract problems using Gemini 1.5 Flash with cost tracking
async function extractProblems(text: string, bookId: string): Promise<{ problems: Problem[], costBreakdown: CostBreakdown }> {
  try {
    console.log(`🤖 Extracting problems using Gemini 2.5 Flash...`);
    
    const result = await client.models.generateContent({
      model: 'models/gemini-2.5-flash',
      contents: [{ parts: [{ text: PROBLEM_EXTRACTION_PROMPT + text }] }],
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 8192,
      }
    });
    
    // 🆕 Calculate cost breakdown from API response
    console.log('🔍 Debug: usageMetadata:', result.usageMetadata);
    console.log('🔍 Debug: Response keys:', Object.keys(result));
    const tokenUsage = GeminiCostCalculator.createTokenUsage(result, 'gemini-2.5-flash', bookId);
    const costBreakdown = GeminiCostCalculator.calculateCost(tokenUsage);
    
    console.log(`💰 ${GeminiCostCalculator.generateCostSummary('problem-finder', costBreakdown)}`);
    
    if (!result.candidates?.[0]?.content?.parts?.[0]?.text) {
      throw new Error('No response from Gemini API');
    }
    
    const responseText = result.candidates[0].content.parts[0].text;
    console.log('📝 Raw Gemini response:', responseText.substring(0, 200) + '...');
    
    // Parse JSON response
    let parsedResponse;
    try {
      // Extract JSON from response (handle potential markdown formatting)
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }
      parsedResponse = JSON.parse(jsonMatch[0]);
    } catch (parseError) {
      console.error('Failed to parse JSON response:', parseError);
      console.error('Raw response:', responseText);
      throw new Error('Invalid JSON response from Gemini');
    }
    
    // Transform to Problem objects with UUIDs
    const problems: Problem[] = parsedResponse.problems.map((p: any) => ({
      ...p,
      id: uuidv4()
    }));
    
    console.log(`✅ Extracted ${problems.length} problems`);
    return { problems, costBreakdown };
    
  } catch (error) {
    console.error('Error extracting problems:', error);
    throw error;
  }
}

// Process single book transcription
async function processBookTranscription(bookData: BookTranscription): Promise<RawProblems> {
  console.log(`\n📚 Processing book: "${bookData.title}" by ${bookData.author}`);
  console.log(`📝 Transcription length: ${bookData.transcription.length} characters`);
  
  const startTime = Date.now();
  let totalCacheHits = 0;
  let totalCacheMisses = 0;
  let totalDeduplicationCount = 0;
  
  // For now, process without chunking (since our sample transcriptions are small)
  const { problems: extractedProblems, costBreakdown: extractionCostBreakdown } = await extractProblems(bookData.transcription, bookData.id);
  
  // Deduplicate using embeddings
  console.log('\n🔍 Starting embedding-based deduplication...');
  const uniqueProblems: Problem[] = [];
  
  for (const problem of extractedProblems) {
    const { isDuplicate, similarity, duplicateId, cacheHits, cacheMisses } = await isDuplicateProblem(
      problem.description, 
      uniqueProblems
    );
    
    totalCacheHits += cacheHits;
    totalCacheMisses += cacheMisses;
    
    if (isDuplicate) {
      console.log(`🔄 Duplicate found: "${problem.description.substring(0, 50)}..." (similarity: ${similarity?.toFixed(3)})`);
      totalDeduplicationCount++;
    } else {
      uniqueProblems.push(problem);
      console.log(`✅ Unique problem: "${problem.description.substring(0, 50)}..."`);
    }
    
    // Rate limiting pause
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  const processingTime = Date.now() - startTime;
  console.log(`\n📊 Processing complete in ${processingTime}ms:`);
  console.log(`   - Original problems: ${extractedProblems.length}`);
  console.log(`   - Unique problems: ${uniqueProblems.length}`);
  console.log(`   - Duplicates removed: ${totalDeduplicationCount}`);
  console.log(`   - Cache hits: ${totalCacheHits}`);
  console.log(`   - Cache misses: ${totalCacheMisses}`);
  
  const rawProblems: RawProblems = {
    book_id: bookData.id,
    extraction_timestamp: new Date().toISOString(),
    problems: uniqueProblems,
    processing_metadata: {
      model: 'gemini-2.5-flash',
      extraction_confidence: 0.85, // TODO: Calculate from Gemini response
      total_problems_found: extractedProblems.length,
      chunk_size: CHUNK_MAX_CHARS,
      total_chunks_processed: 1, // No chunking yet
      deduplication_count: totalDeduplicationCount,
      embedding_cache_hits: totalCacheHits,
      embedding_cache_misses: totalCacheMisses,
      cost_breakdown: extractionCostBreakdown // 🆕 ADDED
    }
  };
  
  // Validate schema
  RawProblemsSchema.parse(rawProblems);
  return rawProblems;
}

// Main execution function
async function runProblemFinder(): Promise<void> {
  console.log('🚀 Starting Problem Finder with Embedding-based Deduplication...');
  
  try {
    // Initialize Redis
    await initRedis();
    
    // Test API connectivity
    console.log('🧪 Testing Gemini API connectivity...');
    const testEmbedding = await generateEmbedding('test connection');
    console.log(`✅ Gemini API connected (embedding dimension: ${testEmbedding.length})`);
    
    // Load JSONL data
    console.log('\n📖 Loading books from JSONL...');
    const jsonlPath = process.argv[2] || '../../data/datasets/books-transcriptions.jsonl';
    console.log(`📁 Using file: ${jsonlPath}`);
    const books = readJsonl<BookTranscription>(jsonlPath);
    
    console.log(`Found ${books.length} books to process`);
    
    // Process each book
    const updatedBooks: BookTranscription[] = [];
    
    for (let i = 0; i < books.length; i++) {
      const book = books[i];
      
      // Skip if already processed
      if (book.raw_problems) {
        console.log(`⏩ Skipping "${book.title}" - already processed`);
        updatedBooks.push(book);
        continue;
      }
      
      // Validate book data
      const validatedBook = BookTranscriptionSchema.parse(book);
      
      // Process book
      const rawProblems = await processBookTranscription(validatedBook);
      
      // Update book with results
      const updatedBook = {
        ...validatedBook,
        raw_problems: rawProblems
      };
      
      updatedBooks.push(updatedBook);
      
      // Rate limiting between books
      if (i < books.length - 1) {
        console.log('⏸️  Pausing 2s before next book...');
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
    
    // Write updated JSONL
    console.log('\n💾 Writing updated JSONL...');
    writeJsonl(jsonlPath, updatedBooks);
    
    console.log('🎉 Problem Finder completed successfully!');
    console.log('📁 Updated:', jsonlPath);
    
    // Summary
    const totalProblems = updatedBooks.reduce((sum, book) => 
      sum + (book.raw_problems?.problems.length || 0), 0
    );
    console.log(`📊 Total unique problems extracted: ${totalProblems}`);
    
  } catch (error) {
    console.error('❌ Problem Finder failed:', error);
    process.exit(1);
  } finally {
    // Close Redis connection
    if (redisClient) {
      await redisClient.disconnect();
      console.log('🔌 Redis connection closed');
    }
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runProblemFinder();
}

export { runProblemFinder, generateEmbedding, isDuplicateProblem, extractProblems };