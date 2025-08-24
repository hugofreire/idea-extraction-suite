# Google Ads API – Credential Setup & Workflow Summary

This document summarizes **all the steps we followed, and every platform we touched**, in order to obtain working credentials for the Google Ads API and run the `google-ads-trends.js` script.

---

## 1. Google Cloud Console

| Step | Action |
|------|--------|
| 1.1 | **Create / select a Google Cloud project** (https://console.cloud.google.com). |
| 1.2 | **Enable the *Google Ads API*** for that project (APIs & Services → Library). |
| 1.3 | **Configure OAuth consent screen** (External ➜ internal use is fine). |
| 1.4 | **Create OAuth 2.0 client credentials**<br/>• Application type → *Web application*<br/>• Add an **authorised redirect URI** pointing to your local dev machine, e.g. `http://localhost:8888/oauth2callback`.<br/>• Note the **`CLIENT_ID`** and **`CLIENT_SECRET`**. |

> **Platform:** Google Cloud Console

---

## 2. Google Ads – API Center

| Step | Action |
|------|--------|
| 2.1 | In the **Google Ads UI** (https://ads.google.com), navigate to *Tools & settings → Setup → API Center*. |
| 2.2 | Click **Apply** and fill out the form:  
• Company type → *ADVERTISER*  
• Tool type → *Internal full-service tool* (reporting + campaign management)  
• Provide a concise business explanation of the tool (see § 4). |
| 2.3 | **Receive Developer Token (TEST status)** immediately. |
| 2.4 | Complete the follow-up questionnaire to request **BASIC ACCESS**.  |
| 2.5 | Wait for approval email ☑️. |

> **Platform:** Google Ads UI → API Center

---

## 3. Local Machine (command-line)

| Step | Action |
|------|--------|
| 3.1 | `npm install google-ads-api googleapis open dotenv` |
| 3.2 | Create a **`.env`** file storing:<br/>
```
GOOGLE_ADS_CLIENT_ID=...          # From Cloud Console
GOOGLE_ADS_CLIENT_SECRET=...
GOOGLE_ADS_DEV_TOKEN=...          # From API Center (now BASIC)
GOOGLE_ADS_REFRESH_TOKEN=...      # Generated in step 3.4
GOOGLE_ADS_CUST_ID=...            # Google Ads customer ID (######-####)
```
| 3.3 | Write **`generate-refresh-token.js`** to run a local OAuth flow. |
| 3.4 | Run `node generate-refresh-token.js`  → Opens browser, you log in, Google redirects back to `http://localhost:8888/oauth2callback`, the script prints a **refresh token**. |
| 3.5 | Update `.env` with that `GOOGLE_ADS_REFRESH_TOKEN`. |
| 3.6 | Run **`node google-ads-trends.js "electric scooter"`** – success ✅. |

> **Platform:** Local development machine (Node.js scripts)

---

## 4. Information Provided in the Access Application

A concise version of what we submitted:

> *We are building an **internal CLI tool** used solely by company employees to research keyword trends, generate reports, and occasionally create campaigns. The tool queries **Keyword Plan Idea** endpoints (historical metrics) and may create draft campaigns for internal analysis. No third-party users access the tool; no data is resold.*

This matched **Company type = *ADVERTISER*** and **Tool type = *Internal full-service* (reporting + campaign management)**.

---

## 5. Files Created in This Repository

| File | Purpose |
|------|---------|
| `generate-refresh-token.js` | One-time OAuth helper to obtain the refresh token. |
| `google-ads-trends.js` | Core logic to fetch month-by-month search volume for a keyword. |
| `bin/keyword-trend.js` | **CLI wrapper** (see below). |
| `.env` | Stores all secrets locally (never committed – in `.gitignore`). |

---

## 6. Quick Reference – Environment Variables

| Name | Source |
|------|--------|
| `GOOGLE_ADS_CLIENT_ID` | Google Cloud → OAuth client │
| `GOOGLE_ADS_CLIENT_SECRET` | Google Cloud → OAuth client │
| `GOOGLE_ADS_DEV_TOKEN` | Google Ads → API Center │
| `GOOGLE_ADS_REFRESH_TOKEN` | Generated locally via OAuth flow │
| `GOOGLE_ADS_CUST_ID` | Your Google Ads customer ID │
| `LOGIN_CUSTOMER_ID` *(optional)* | Manager account ID (if using MCC) │

---

### That's it!
With these credentials in place you can call the CLI below or import `keywordTrend()` in any Node script. 