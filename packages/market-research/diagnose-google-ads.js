import 'dotenv/config';
import { GoogleAdsApi } from 'google-ads-api';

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

async function diagnoseGoogleAdsIssues() {
  console.log('🏥 Diagnosing Google Ads API Issues...\n');
  
  const {
    GOOGLE_ADS_CLIENT_ID,
    GOOGLE_ADS_CLIENT_SECRET,
    GOOGLE_ADS_REFRESH_TOKEN,
    GOOGLE_ADS_DEV_TOKEN,
    GOOGLE_ADS_CUST_ID,
    LOGIN_CUSTOMER_ID
  } = checkEnvironmentVariables();

  console.log('🔐 Credentials Check:');
  console.log(`   Customer ID: ${GOOGLE_ADS_CUST_ID}`);
  console.log(`   Customer ID (formatted): ${GOOGLE_ADS_CUST_ID.replace(/-/g, '')}`);
  console.log(`   Developer Token: ${GOOGLE_ADS_DEV_TOKEN.substring(0, 10)}...`);
  console.log(`   Client ID: ${GOOGLE_ADS_CLIENT_ID.substring(0, 20)}...`);
  console.log(`   Login Customer ID: ${LOGIN_CUSTOMER_ID || 'Not set'}\n`);

  // Test 1: Basic client creation
  console.log('🧪 Test 1: Basic Client Creation');
  let client, customer;
  try {
    client = new GoogleAdsApi({
      client_id: GOOGLE_ADS_CLIENT_ID,
      client_secret: GOOGLE_ADS_CLIENT_SECRET,
      developer_token: GOOGLE_ADS_DEV_TOKEN,
    });
    console.log('   ✅ GoogleAdsApi client created successfully\n');
  } catch (error) {
    console.log('   ❌ Client creation failed:', error.message);
    return;
  }

  // Test 2: Customer object creation
  console.log('🧪 Test 2: Customer Object Creation');
  try {
    customer = client.Customer({
      customer_id: GOOGLE_ADS_CUST_ID,
      login_customer_id: LOGIN_CUSTOMER_ID,
      refresh_token: GOOGLE_ADS_REFRESH_TOKEN,
    });
    console.log('   ✅ Customer object created successfully\n');
  } catch (error) {
    console.log('   ❌ Customer creation failed:', error.message);
    return;
  }

  // Test 3: Try different customer ID formats
  console.log('🧪 Test 3: Customer ID Format Testing');
  const customerIdFormats = [
    GOOGLE_ADS_CUST_ID, // Original with dashes
    GOOGLE_ADS_CUST_ID.replace(/-/g, ''), // No dashes
    `customers/${GOOGLE_ADS_CUST_ID.replace(/-/g, '')}`, // Resource name format
  ];

  for (const custId of customerIdFormats) {
    try {
      console.log(`   Testing customer ID format: "${custId}"`);
      const testCustomer = client.Customer({
        customer_id: custId,
        login_customer_id: LOGIN_CUSTOMER_ID,
        refresh_token: GOOGLE_ADS_REFRESH_TOKEN,
      });
      
      // Try a very basic query that should work
      const basicQuery = 'SELECT customer.id FROM customer LIMIT 1';
      await testCustomer.query(basicQuery);
      console.log(`   ✅ Format "${custId}" works!`);
      break;
    } catch (error) {
      console.log(`   ❌ Format "${custId}" failed: ${error.message.substring(0, 100)}...`);
    }
  }
  console.log();

  // Test 4: Try Manager Account approach
  if (LOGIN_CUSTOMER_ID) {
    console.log('🧪 Test 4: Manager Account Testing');
    try {
      const managerCustomer = client.Customer({
        customer_id: LOGIN_CUSTOMER_ID,
        refresh_token: GOOGLE_ADS_REFRESH_TOKEN,
      });
      
      const query = 'SELECT customer.id, customer.descriptive_name FROM customer LIMIT 5';
      const result = await managerCustomer.query(query);
      console.log('   ✅ Manager account access works!');
      console.log('   📊 Available customers:', result.length);
      result.forEach(customer => {
        console.log(`     - ID: ${customer.customer.id}, Name: ${customer.customer.descriptive_name}`);
      });
    } catch (error) {
      console.log('   ❌ Manager account failed:', error.message);
    }
    console.log();
  }

  // Test 5: Check API version and package info
  console.log('🧪 Test 5: Package and Version Info');
  try {
    const packagePath = '/Users/hugo/Documents/WebstormProjects/idea-extraction-suite/packages/market-research/node_modules/google-ads-api/package.json';
    const fs = await import('fs');
    if (fs.existsSync(packagePath)) {
      const packageInfo = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
      console.log(`   📦 google-ads-api version: ${packageInfo.version}`);
      console.log(`   📦 Description: ${packageInfo.description}`);
    }
  } catch (error) {
    console.log('   ❌ Could not read package info');
  }

  // Test 6: Try a very simple accessible endpoint
  console.log('\n🧪 Test 6: Testing Basic Accessible Endpoints');
  try {
    // Try to list customers - this should be very basic
    console.log('   Testing: customers listing...');
    const result = await customer.listAccessibleCustomers();
    console.log('   ✅ listAccessibleCustomers() works!');
    console.log('   📊 Accessible customers:', result);
  } catch (error) {
    console.log('   ❌ listAccessibleCustomers() failed:', error.message);
  }

  // Test 7: Direct GRPC connection test
  console.log('\n🧪 Test 7: Testing Different Query Approaches');
  const testQueries = [
    'SELECT customer.id FROM customer LIMIT 1',
    'SELECT campaign.id FROM campaign LIMIT 1',
    'SELECT ad_group.id FROM ad_group LIMIT 1',
  ];

  for (const query of testQueries) {
    try {
      console.log(`   Testing query: "${query}"`);
      const result = await customer.query(query);
      console.log(`   ✅ Query works! Results: ${result.length}`);
      break; // If one works, we know the connection is good
    } catch (error) {
      console.log(`   ❌ Query failed: ${error.message.substring(0, 80)}...`);
    }
  }

  console.log('\n🏥 Diagnosis complete!');
}

// Run the diagnosis
try {
  await diagnoseGoogleAdsIssues();
} catch (error) {
  console.error('💥 Diagnosis failed:', error.message);
  console.error('Full error:', error);
}