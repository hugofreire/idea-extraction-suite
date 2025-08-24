import 'dotenv/config';
import { keywordTrend } from './src/google-ads-trends.js';

console.log('🧪 Testing Google Ads API integration...');

try {
  const result = await keywordTrend('coffee', ['2840']);
  console.log('✅ Google Ads API test successful!');
  console.log('Result:', result);
} catch (error) {
  console.error('❌ Google Ads API test failed:', error.message);
  console.error('Full error:', error);
}