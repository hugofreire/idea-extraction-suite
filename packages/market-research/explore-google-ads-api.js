import 'dotenv/config';
import { GoogleAdsApi, enums } from 'google-ads-api';

function checkEnvironmentVariables() {
  const {
    GOOGLE_ADS_CLIENT_ID,
    GOOGLE_ADS_CLIENT_SECRET,
    GOOGLE_ADS_REFRESH_TOKEN,
    GOOGLE_ADS_DEV_TOKEN,
    GOOGLE_ADS_CUST_ID,
    LOGIN_CUSTOMER_ID,
  } = process.env;

  if (!GOOGLE_ADS_DEV_TOKEN || !GOOGLE_ADS_CLIENT_ID || !GOOGLE_ADS_CLIENT_SECRET || !GOOGLE_ADS_REFRESH_TOKEN || !GOOGLE_ADS_CUST_ID) {
    throw new Error('Missing required environment variables. Check your .env file.');
  }

  return {
    GOOGLE_ADS_CLIENT_ID,
    GOOGLE_ADS_CLIENT_SECRET,
    GOOGLE_ADS_REFRESH_TOKEN,
    GOOGLE_ADS_DEV_TOKEN,
    GOOGLE_ADS_CUST_ID,
    LOGIN_CUSTOMER_ID
  };
}

async function exploreGoogleAdsAPI() {
  console.log('🔍 Exploring Google Ads API structure...\n');
  
  const {
    GOOGLE_ADS_CLIENT_ID,
    GOOGLE_ADS_CLIENT_SECRET,
    GOOGLE_ADS_REFRESH_TOKEN,
    GOOGLE_ADS_DEV_TOKEN,
    GOOGLE_ADS_CUST_ID,
    LOGIN_CUSTOMER_ID
  } = checkEnvironmentVariables();

  const client = new GoogleAdsApi({
    client_id: GOOGLE_ADS_CLIENT_ID,
    client_secret: GOOGLE_ADS_CLIENT_SECRET,
    developer_token: GOOGLE_ADS_DEV_TOKEN,
  });

  const customer = client.Customer({
    customer_id: GOOGLE_ADS_CUST_ID,
    login_customer_id: LOGIN_CUSTOMER_ID,
    refresh_token: GOOGLE_ADS_REFRESH_TOKEN,
  });

  console.log('✅ Successfully created Google Ads API client and customer\n');

  // 1. Explore top-level customer services
  console.log('📋 Available services on customer object:');
  const services = Object.keys(customer).filter(key => typeof customer[key] === 'object' && customer[key] !== null);
  services.forEach(service => console.log(`  - ${service}`));
  console.log(`\n📊 Total services: ${services.length}\n`);

  // 2. Examine keywordPlanIdeas service specifically
  if (customer.keywordPlanIdeas) {
    console.log('🎯 Examining keywordPlanIdeas service:');
    const keywordPlanMethods = Object.getOwnPropertyNames(customer.keywordPlanIdeas);
    keywordPlanMethods.forEach(method => {
      if (typeof customer.keywordPlanIdeas[method] === 'function') {
        console.log(`  - ${method}()`);
      }
    });
    console.log();
  }

  // 3. Look for keyword-related services
  console.log('🔑 Keyword-related services:');
  const keywordServices = services.filter(s => s.toLowerCase().includes('keyword'));
  keywordServices.forEach(service => {
    console.log(`  - ${service}`);
    if (customer[service]) {
      const methods = Object.getOwnPropertyNames(customer[service]).filter(m => 
        typeof customer[service][m] === 'function'
      );
      methods.forEach(method => console.log(`    → ${method}()`));
    }
  });
  console.log();

  // 4. Test actual available methods on keywordPlanIdeas
  console.log('🧪 Testing keywordPlanIdeas methods:\n');
  
  // Test 1: Try generateKeywordIdeas (common alternative)
  try {
    console.log('   Testing: generateKeywordIdeas()');
    if (customer.keywordPlanIdeas.generateKeywordIdeas) {
      const result = await customer.keywordPlanIdeas.generateKeywordIdeas({
        customer_id: GOOGLE_ADS_CUST_ID.replace(/-/g, ''),
        language: 'languageConstants/1000', // English
        geo_target_constants: ['geoTargetConstants/2840'], // US
        keyword_plan_network: enums.KeywordPlanNetwork.GOOGLE_SEARCH,
        keyword_seed: {
          keywords: ['coffee']
        }
      });
      console.log('   ✅ generateKeywordIdeas() works!');
      console.log('   📊 Result type:', typeof result);
      console.log('   📊 Result keys:', Object.keys(result));
      if (result.results && result.results.length > 0) {
        console.log('   📊 First result keys:', Object.keys(result.results[0]));
      }
    } else {
      console.log('   ❌ generateKeywordIdeas() not available');
    }
  } catch (error) {
    console.log('   ❌ generateKeywordIdeas() failed:', error.message);
  }

  console.log();

  // Test 2: Try the original method to confirm it fails
  try {
    console.log('   Testing: generateKeywordHistoricalMetrics() (original failing method)');
    if (customer.keywordPlanIdeas.generateKeywordHistoricalMetrics) {
      await customer.keywordPlanIdeas.generateKeywordHistoricalMetrics({
        customer_id: GOOGLE_ADS_CUST_ID.replace(/-/g, ''),
        keywords: ['coffee'],
        keywordPlanNetwork: enums.KeywordPlanNetwork.GOOGLE_SEARCH,
      });
      console.log('   ✅ generateKeywordHistoricalMetrics() works!');
    } else {
      console.log('   ❌ generateKeywordHistoricalMetrics() method does not exist');
    }
  } catch (error) {
    console.log('   ❌ generateKeywordHistoricalMetrics() failed:', error.message);
  }

  console.log();

  // Test 3: Try different keyword services
  if (customer.keywordPlanAdGroups) {
    try {
      console.log('   Testing: keywordPlanAdGroups service');
      console.log('   Available methods:', Object.getOwnPropertyNames(customer.keywordPlanAdGroups).filter(m => 
        typeof customer.keywordPlanAdGroups[m] === 'function'
      ));
    } catch (error) {
      console.log('   ❌ keywordPlanAdGroups failed:', error.message);
    }
  }

  console.log();

  // Test 4: Try Google Ads query language approach
  try {
    console.log('   Testing: Google Ads Query Language approach');
    const query = `
      SELECT
        keyword_view.resource_name,
        keyword_view.ad_group_keyword.keyword.text,
        keyword_view.ad_group_keyword.keyword.match_type,
        metrics.clicks,
        metrics.impressions,
        metrics.ctr
      FROM keyword_view
      WHERE segments.date DURING LAST_30_DAYS
      LIMIT 1
    `;
    
    const result = await customer.query(query);
    console.log('   ✅ Query approach works!');
    console.log('   📊 Query result type:', typeof result);
    console.log('   📊 Results length:', result.length);
  } catch (error) {
    console.log('   ❌ Query approach failed:', error.message);
  }

  console.log('\n🎉 API exploration complete!');
}

// Run the exploration
try {
  await exploreGoogleAdsAPI();
} catch (error) {
  console.error('💥 Exploration failed:', error.message);
  console.error('Full error:', error);
}