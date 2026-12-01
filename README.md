# LoanFlow by McOwino

Global single-lender loan-management starter built with:
- Static frontend (GitHub Pages or Vercel)
- Vercel serverless API (secrets and payment verification stay server-side)
- Google Apps Script + Google Sheets data store
- IntaSend payment adapter for the disclosed loan-assessment/processing fee

## Important lending and fee policy

**Paying the processing fee does not guarantee loan approval.** Every application is assessed separately against the lender's disclosed eligibility and underwriting rules. Applications can be declined after assessment. The fee is for the stated application/assessment service, not a purchase of approval.

Before enabling collection:
1. Have local counsel/compliance review whether an upfront loan application fee is permitted in every country served.
2. Show the exact fee, currency, purpose, refund/cancellation policy, lender identity, and complaint channel before payment.
3. Do not charge applicants in jurisdictions where upfront fees are prohibited or where the required licence/authorization is absent.
4. Do not use "guaranteed loan", "pre-approved", or equivalent claims.
5. Configure each country/currency/product and legally required disclosures. This starter deliberately defaults to a single configured fee and a manual review queue; it is not a legal/compliance certification.

## Project layout

- `frontend/` — responsive borrower portal and admin shell
- `vercel-api/` — server-side API, Apps Script relay, IntaSend checkout initiation and verification
- `apps-script/Code.gs` — Sheets-backed data service

## Deployment

### 1) Google Sheets + Apps Script
1. Create a Google Sheet and copy its ID.
2. Open Extensions → Apps Script and paste `apps-script/Code.gs`.
3. In Apps Script Project Settings → Script Properties, set:
   - `SPREADSHEET_ID` = your sheet ID
   - `API_SHARED_SECRET` = long random secret (at least 32 random bytes)
   - `ADMIN_EMAILS` = comma-separated admin emails
4. Run `setupSheets()` once and authorize.
5. Deploy → New deployment → Web app:
   - Execute as: Me
   - Who has access: Anyone (the API shared secret protects calls)
6. Copy the Web App URL.

### 2) Vercel API
Deploy the contents of `vercel-api/` as a Vercel project. Set these Environment Variables:
- `APPS_SCRIPT_URL` = Apps Script Web App URL
- `APPS_SCRIPT_SECRET` = same value as `API_SHARED_SECRET`
- `INTASEND_SECRET_KEY` = live or test secret key (use test until reviewed)
- `INTASEND_PUBLISHABLE_KEY` = publishable key if your chosen IntaSend flow requires it
- `INTASEND_BASE_URL` = `https://payment.intasend.com` (verify current provider endpoint in your merchant dashboard/docs)
- `APP_BASE_URL` = deployed frontend origin, e.g. `https://yourdomain.com`
- `PROCESSING_FEE_AMOUNT` = numeric amount in the selected fee currency
- `PROCESSING_FEE_CURRENCY` = ISO 4217 currency, e.g. `KES`
- `PROCESSING_FEE_LABEL` = clear description, e.g. `Loan application assessment fee`
- `ALLOWED_ORIGINS` = comma-separated frontend origins
- `ADMIN_API_KEY` = long random admin API key (rotate regularly)
- `SESSION_SECRET` = long random secret
- `NODE_ENV` = `production`

**Never put secret keys in frontend JavaScript, GitHub, or Google Sheets.**

The IntaSend endpoint/request shape can vary by product/account/API version. `lib/intasend.js` isolates that adapter. Confirm the exact endpoint and fields against your current IntaSend account documentation before going live. Do not switch to live keys until a real test transaction and webhook signature verification are confirmed.

### 3) Frontend
- For GitHub Pages: publish `frontend/` as the site root. Set `API_BASE_URL` in `frontend/config.js` to your Vercel deployment URL.
- For Vercel: deploy `frontend/` as a separate static project, or combine it with the API project and adjust routes.
- Replace `support@yourdomain.com`, lender legal identity and policy links before launch.

### 4) Meta tags
The frontend includes SEO, Open Graph, Twitter, theme-color, canonical and robots metadata. Replace the example domain and social image with your production values. Add equivalent metadata to every future application page.

## Fee and application workflow
1. Applicant registers and completes the application.
2. Server creates an application with status `AWAITING_FEE`.
3. Server creates a payment request for the disclosed processing fee.
4. IntaSend payment is verified server-side (never trust the browser redirect).
5. Only after verified payment does the application move to `PENDING_REVIEW`.
6. An authorized lender admin approves or declines after underwriting.
7. Payment is recorded separately from loan principal and repayments.
8. If declined, the application remains declined. Fee refunds are handled according to the legally reviewed disclosed policy; this starter does not promise a refund or keep the fee automatically in every jurisdiction.

## API endpoints
- `POST /api/register`
- `POST /api/login`
- `POST /api/apply`
- `POST /api/fee/checkout`
- `GET /api/fee/verify?invoice_id=...`
- `GET /api/me`
- `GET /api/loans`
- `POST /api/admin/decision`
- `GET /api/admin/overview`

This is a functional starter, not a substitute for professional security testing, licensed lending operations, KYC/AML controls, privacy compliance, accounting review, or country-specific legal advice.
