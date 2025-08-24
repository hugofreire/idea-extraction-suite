#!/usr/bin/env node
import 'dotenv/config';
import { keywordTrend } from '../src/google-ads-trends.js';

const usage = `\nkeyword-trend <keyword> [--geo=ID1,ID2,...]\n\nOptions:\n  <keyword>          Keyword to look up (wrap in quotes if it contains spaces)\n  --geo=<ids>        Comma-separated list of Google geo-target IDs (optional)\n  -h, --help         Show this help\n\nExamples:\n  keyword-trend "electric scooter"\n  keyword-trend "electric scooter" --geo=2840\n  keyword-trend "coffee" --geo=2840,1000\n`;

const args = process.argv.slice(2);

if (args.length === 0 || args.includes('-h') || args.includes('--help')) {
  console.log(usage);
  process.exit(0);
}

const keyword = args[0];
let geoList = [];

for (const arg of args.slice(1)) {
  if (arg.startsWith('--geo=')) {
    geoList = arg.replace('--geo=', '').split(',').filter(Boolean);
  }
}

(async () => {
  try {
    const data = await keywordTrend(keyword, geoList);
    if (data.length === 0) {
      console.log('No historical metrics found for that keyword.');
    } else {
      console.table(data);
    }
  } catch (err) {
    console.error('Error:', err.message || err);
    process.exit(1);
  }
})(); 