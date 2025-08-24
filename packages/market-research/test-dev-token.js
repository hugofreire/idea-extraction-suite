import 'dotenv/config';
import { GoogleAdsApi } from 'google-ads-api';

async function testDeveloperToken() {
  console.log('🔑 Testing Developer Token Issues...\n');
  
  const {
    GOOGLE_ADS_CLIENT_ID,
    GOOGLE_ADS_CLIENT_SECRET,
    GOOGLE_ADS_REFRESH_TOKEN,
    GOOGLE_ADS_DEV_TOKEN,
    GOOGLE_ADS_CUST_ID,
  } = process.env;

  console.log('📋 Developer Token Analysis:');
  console.log(`   Token: ${GOOGLE_ADS_DEV_TOKEN}`);
  console.log(`   Length: ${GOOGLE_ADS_DEV_TOKEN?.length} characters`);
  console.log(`   Format: ${GOOGLE_ADS_DEV_TOKEN?.match(/^[A-Za-z0-9_-]+$/) ? 'Valid format' : 'Invalid format'}`);
  console.log();

  // Common Google Ads API Developer Token issues:
  console.log('🚨 Common Developer Token Issues:');
  console.log('   1. Token not approved by Google (needs approval for production)');
  console.log('   2. Token associated with test account vs production account');
  console.log('   3. Token expired or revoked');
  console.log('   4. Account not linked to developer token');
  console.log('   5. Developer token lacks necessary permissions\n');

  // Test different authentication approaches
  console.log('🧪 Testing Alternative Authentication Methods:\n');

  // Test 1: Try with minimal configuration
  try {
    console.log('   Test 1: Minimal client configuration');
    const client = new GoogleAdsApi({
      client_id: GOOGLE_ADS_CLIENT_ID,
      client_secret: GOOGLE_ADS_CLIENT_SECRET,
      developer_token: GOOGLE_ADS_DEV_TOKEN,
    });

    const customer = client.Customer({
      customer_id: GOOGLE_ADS_CUST_ID.replace(/-/g, ''),
      refresh_token: GOOGLE_ADS_REFRESH_TOKEN,
    });

    // Try to get customer info - most basic call
    await customer.query('SELECT customer.id FROM customer LIMIT 1');
    console.log('   ✅ Basic authentication works!');
  } catch (error) {
    console.log('   ❌ Basic authentication failed:', error.message);
    
    // Check specific error codes that indicate developer token issues
    if (error.message.includes('UNIMPLEMENTED')) {
      console.log('   🔍 UNIMPLEMENTED error suggests:');
      console.log('      - Developer token may not be approved');
      console.log('      - Account may be in test mode');
      console.log('      - API version mismatch');
    }
  }

  // Test 2: Try different google-ads-api versions (check what's available)
  console.log('\n   Test 2: Package version compatibility');
  try {
    const fs = await import('fs');
    const packageJson = JSON.parse(fs.readFileSync('./package.json', 'utf8'));
    console.log(`   Current google-ads-api: ${packageJson.dependencies['google-ads-api']}`);
    
    // Check if there are different versions we could try
    console.log('   💡 Suggestion: Try downgrading to google-ads-api@16.x or @15.x');
    console.log('   💡 Google Ads API versions: v15, v16, v17 (current might be too new)');
  } catch (error) {
    console.log('   ❌ Could not check package versions');
  }

  // Test 3: Check if this is a test vs production account issue
  console.log('\n   Test 3: Account Type Analysis');
  const customerIdNum = parseInt(GOOGLE_ADS_CUST_ID.replace(/-/g, ''));
  console.log(`   Customer ID as number: ${customerIdNum}`);
  
  if (customerIdNum < 1000000000) {
    console.log('   🚨 WARNING: Customer ID seems low - might be a test account');
    console.log('   💡 Test accounts have limited API access');
  } else {
    console.log('   ✅ Customer ID format looks like production account');
  }

  // Test 4: Try OAuth2 flow verification
  console.log('\n   Test 4: OAuth Token Verification');
  try {
    console.log(`   Refresh Token: ${GOOGLE_ADS_REFRESH_TOKEN.substring(0, 20)}...`);
    console.log('   💡 Refresh tokens should start with "1//0" for offline access');
    
    if (!GOOGLE_ADS_REFRESH_TOKEN.startsWith('1//0')) {
      console.log('   🚨 WARNING: Refresh token format looks unusual');
    } else {
      console.log('   ✅ Refresh token format looks correct');
    }
  } catch (error) {
    console.log('   ❌ Could not verify refresh token');
  }

  console.log('\n🎯 LIKELY ROOT CAUSE:');
  console.log('   The "12 UNIMPLEMENTED" error with ALL API methods suggests:');
  console.log('   1. 🔴 Developer token needs approval from Google');
  console.log('   2. 🔴 Account is in test mode with limited API access');
  console.log('   3. 🔴 google-ads-api package version incompatibility');
  console.log('   4. 🔴 Developer token lacks required permissions\n');

  console.log('💡 RECOMMENDED FIXES:');
  console.log('   1. Check Google Ads Developer Token status in Google Ads account');
  console.log('   2. Apply for production access if using test account');
  console.log('   3. Try downgrading google-ads-api to version 16.x');
  console.log('   4. Verify the Google Ads account has API access enabled');
  console.log('   5. Consider using Google Trends API instead for keyword research');
}

try {
  await testDeveloperToken();
} catch (error) {
  console.error('💥 Test failed:', error.message);
}