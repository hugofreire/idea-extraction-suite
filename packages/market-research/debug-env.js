import 'dotenv/config';

function checkEnvironmentVariables() {
  const {
    GOOGLE_ADS_CLIENT_ID,
    GOOGLE_ADS_CLIENT_SECRET,
    GOOGLE_ADS_REFRESH_TOKEN,
    GOOGLE_ADS_DEV_TOKEN,
    GOOGLE_ADS_CUST_ID,
    LOGIN_CUSTOMER_ID, // Optional: for manager accounts
  } = process.env;

  console.log('Environment check:');
  console.log('GOOGLE_ADS_CLIENT_ID:', !!GOOGLE_ADS_CLIENT_ID);
  console.log('GOOGLE_ADS_CLIENT_SECRET:', !!GOOGLE_ADS_CLIENT_SECRET);
  console.log('GOOGLE_ADS_REFRESH_TOKEN:', !!GOOGLE_ADS_REFRESH_TOKEN);
  console.log('GOOGLE_ADS_DEV_TOKEN:', !!GOOGLE_ADS_DEV_TOKEN);
  console.log('GOOGLE_ADS_CUST_ID:', !!GOOGLE_ADS_CUST_ID);

  if (!GOOGLE_ADS_DEV_TOKEN || !GOOGLE_ADS_CLIENT_ID || !GOOGLE_ADS_CLIENT_SECRET || !GOOGLE_ADS_REFRESH_TOKEN || !GOOGLE_ADS_CUST_ID) {
    console.log('Missing variables:');
    if (!GOOGLE_ADS_DEV_TOKEN) console.log('- GOOGLE_ADS_DEV_TOKEN');
    if (!GOOGLE_ADS_CLIENT_ID) console.log('- GOOGLE_ADS_CLIENT_ID');
    if (!GOOGLE_ADS_CLIENT_SECRET) console.log('- GOOGLE_ADS_CLIENT_SECRET');
    if (!GOOGLE_ADS_REFRESH_TOKEN) console.log('- GOOGLE_ADS_REFRESH_TOKEN');
    if (!GOOGLE_ADS_CUST_ID) console.log('- GOOGLE_ADS_CUST_ID');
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

try {
  const result = checkEnvironmentVariables();
  console.log('✅ All environment variables found!');
} catch (error) {
  console.error('❌', error.message);
}