import 'dotenv/config';
import { GoogleAdsApi, enums } from 'google-ads-api';
import dayjs from 'dayjs';

function checkEnvironmentVariables() {
  const {
    GOOGLE_ADS_CLIENT_ID,
    GOOGLE_ADS_CLIENT_SECRET,
    GOOGLE_ADS_REFRESH_TOKEN,
    GOOGLE_ADS_DEV_TOKEN,
    GOOGLE_ADS_CUST_ID,
    LOGIN_CUSTOMER_ID, // Optional: for manager accounts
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

/**
 * Fetches month-by-month search volume for the given keyword.
 * @param {string} kw
 * @param {string[]} geoIds  – optional Google geo-target IDs (e.g. ['2840'] for US)
 */
export async function keywordTrend(kw, geoIds = []) {
  const {
    GOOGLE_ADS_CLIENT_ID,
    GOOGLE_ADS_CLIENT_SECRET, 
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

  try {
    const { results } = await customer.keywordPlanIdeas.generateKeywordHistoricalMetrics({
      customer_id: GOOGLE_ADS_CUST_ID.replace(/-/g, ''),
      keywords: [kw],
      keywordPlanNetwork: enums.KeywordPlanNetwork.GOOGLE_SEARCH,
      ...(geoIds.length && { geoTargetConstants: geoIds.map(id => `geoTargetConstants/${id}`) }),
    });

    if (!results || results.length === 0 || !results[0].keyword_metrics || !results[0].keyword_metrics.monthly_search_volumes) {
      console.log(`No historical metrics found for keyword: "${kw}"`);
      return [];
    }

    const vols = results[0].keyword_metrics.monthly_search_volumes;
    return vols.map(m => ({
      month: dayjs(`${m.month} ${m.year}`, 'MMMM YYYY').format('YYYY-MM'),
      searches: Number(m.monthly_searches),
    })).reverse();

  } catch (err) {
    console.error('Error fetching historical metrics:', err.message || err);
    throw err;
  }
}

// quick sanity run
if (import.meta.url.endsWith(process.argv[1]) || import.meta.url.endsWith(process.argv[1] + '.js')) {
    const kw   = process.argv[2] || 'electric scooter';
    const geo  = process.argv[3] ? process.argv[3].split(',') : []; // e.g. "2840" for US
    try {
      const data = await keywordTrend(kw, geo);
      if (data.length > 0) {
        console.table(data);
      }
    } catch (err) {
      console.error("Failed to fetch keyword trends.");
      process.exit(1);
    }
} 