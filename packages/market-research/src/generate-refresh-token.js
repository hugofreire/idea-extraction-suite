import 'dotenv/config';
import { google } from 'googleapis';
import { Server } from 'http';
import url from 'url';
import open from 'open';

const {
  GOOGLE_ADS_CLIENT_ID,
  GOOGLE_ADS_CLIENT_SECRET,
} = process.env;

// This is the port that the local server will listen on.
// This must be one of the "Authorized redirect URIs" in your Google Cloud project.
const PORT = 8888;
const REDIRECT_URI = `http://localhost:${PORT}/oauth2callback`;

const oauth2Client = new google.auth.OAuth2(
  GOOGLE_ADS_CLIENT_ID,
  GOOGLE_ADS_CLIENT_SECRET,
  REDIRECT_URI
);

async function main() {
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: ['https://www.googleapis.com/auth/adwords'],
    prompt: 'consent',
  });

  const server = new Server(async (req, res) => {
    const requestUrl = url.parse(req.url, true);
    if (requestUrl.pathname === '/oauth2callback') {
      const code = requestUrl.query.code;
      if (code) {
        console.log('Authorization code received. Fetching refresh token...');
        
        try {
          const { tokens } = await oauth2Client.getToken(code);
          const refresh_token = tokens.refresh_token;

          if (refresh_token) {
            console.log('\nSUCCESS! Your refresh token is:\n');
            console.log(refresh_token);
            console.log('\nPlease copy this token and add it to your .env file as GOOGLE_ADS_REFRESH_TOKEN');
          } else {
             console.log('\nCould not retrieve refresh token. You may have already authorized this application.');
             console.log('Please visit https://myaccount.google.com/permissions to revoke access and try again.');
          }
          
          res.end('Authentication successful! You can now close this browser window.');
        } catch (error) {
          console.error('Failed to get refresh token:', error.message);
          res.end('Failed to get refresh token. Check the console for more information.');
        } finally {
            server.close();
            process.exit(0);
        }

      } else {
        console.error('No authorization code received.');
        res.end('No authorization code received.');
        server.close();
        process.exit(1);
      }
    }
  });

  server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
      console.error(`Error: Port ${PORT} is already in use. Please close the other application or change the PORT in this script.`);
    } else {
      console.error('An error occurred with the local server:', e);
    }
    process.exit(1);
  });

  server.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
    console.log(`\nWaiting for authentication callback on http://localhost:${PORT}/oauth2callback...`);

    console.log('\nA browser window will now open for you to log in.');
    console.log(`If it does not, please open this URL in your browser: ${authUrl}`);
    // Open the URL without waiting for the browser process to close so the server stays active
    open(authUrl).catch(err => {
      console.error('Failed to open browser automatically:', err.message);
      console.log(`Please open this URL manually in your browser: ${authUrl}`);
    });
  });
}

main().catch(err => {
    console.error(err);
    process.exit(1);
}); 