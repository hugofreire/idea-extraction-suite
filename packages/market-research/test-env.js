import 'dotenv/config';

console.log('Environment variables check:');
console.log('GOOGLE_ADS_REFRESH_TOKEN exists:', !!process.env.GOOGLE_ADS_REFRESH_TOKEN);
console.log('GOOGLE_ADS_DEV_TOKEN exists:', !!process.env.GOOGLE_ADS_DEV_TOKEN);
console.log('GOOGLE_ADS_CLIENT_ID exists:', !!process.env.GOOGLE_ADS_CLIENT_ID);
console.log('GOOGLE_ADS_CUST_ID exists:', !!process.env.GOOGLE_ADS_CUST_ID);

if (process.env.GOOGLE_ADS_REFRESH_TOKEN) {
  console.log('GOOGLE_ADS_REFRESH_TOKEN preview:', process.env.GOOGLE_ADS_REFRESH_TOKEN.substring(0, 20) + '...');
}