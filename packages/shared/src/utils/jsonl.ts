import { readFileSync, writeFileSync, renameSync, unlinkSync } from 'fs';

/**
 * JSONL (JSON Lines) utilities
 * Standardized read/write operations for .jsonl files
 * Used across problem extraction, evaluation, and web viewer packages
 */

/**
 * Read JSONL file and parse each line as JSON
 */
export function readJsonl<T>(filePath: string): T[] {
  try {
    const content = readFileSync(filePath, 'utf8');
    if (!content.trim()) {
      return [];
    }
    
    return content.trim().split('\n').map(line => {
      try {
        return JSON.parse(line) as T;
      } catch (parseError) {
        throw new Error(`Failed to parse JSON line in ${filePath}: ${line.substring(0, 100)}...`);
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('ENOENT')) {
      throw new Error(`JSONL file not found: ${filePath}`);
    }
    throw error;
  }
}

/**
 * Write array of objects to JSONL file
 */
export function writeJsonl<T>(filePath: string, items: T[]): void {
  try {
    const jsonlContent = items.map(item => JSON.stringify(item)).join('\n');
    writeFileSync(filePath, jsonlContent, 'utf8');
  } catch (error) {
    throw new Error(`Failed to write JSONL file ${filePath}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Atomic write to JSONL file (write to temp file, then rename)
 * Safer for important data files
 */
export function writeJsonlAtomic<T>(filePath: string, items: T[]): void {
  const tempPath = `${filePath}.tmp`;
  try {
    writeJsonl(tempPath, items);
    renameSync(tempPath, filePath);
  } catch (error) {
    // Clean up temp file if it exists
    try {
      unlinkSync(tempPath);
    } catch {
      // Ignore cleanup errors
    }
    throw new Error(`Failed to write JSONL file atomically ${filePath}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Merge multiple JSONL files into one
 * Useful for combining processing results
 */
export function mergeJsonl<T>(inputPaths: string[], outputPath: string): void {
  const allItems: T[] = [];
  
  for (const inputPath of inputPaths) {
    const items = readJsonl<T>(inputPath);
    allItems.push(...items);
  }
  
  writeJsonlAtomic(outputPath, allItems);
}

/**
 * Count items in JSONL file without loading all into memory
 */
export function countJsonlItems(filePath: string): number {
  try {
    const content = readFileSync(filePath, 'utf8');
    if (!content.trim()) {
      return 0;
    }
    return content.trim().split('\n').length;
  } catch (error) {
    if (error instanceof Error && error.message.includes('ENOENT')) {
      return 0;
    }
    throw error;
  }
}

/**
 * Stream-read JSONL file in chunks (for large files)
 */
export function* readJsonlStream<T>(filePath: string, chunkSize: number = 1000): Generator<T[], void, unknown> {
  try {
    const content = readFileSync(filePath, 'utf8');
    if (!content.trim()) {
      return;
    }
    
    const lines = content.trim().split('\n');
    for (let i = 0; i < lines.length; i += chunkSize) {
      const chunk = lines.slice(i, i + chunkSize);
      const parsed = chunk.map(line => {
        try {
          return JSON.parse(line) as T;
        } catch (parseError) {
          throw new Error(`Failed to parse JSON line: ${line.substring(0, 100)}...`);
        }
      });
      yield parsed;
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('ENOENT')) {
      throw new Error(`JSONL file not found: ${filePath}`);
    }
    throw error;
  }
}