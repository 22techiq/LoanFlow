# Admin API quick reference

Use these endpoints only from a trusted admin interface or server-side tool. Do not embed `ADMIN_API_KEY` in a public browser app.

`GET /api/admin/overview`
Header: `X-Admin-Key: <ADMIN_API_KEY>`

`POST /api/admin/decision`
Headers: `Content-Type: application/json`, `X-Admin-Key: <ADMIN_API_KEY>`
Body:
```json
{
  "applicationId": "SHEET_APPLICATION_UUID",
  "decision": "APPROVE",
  "reason": "Affordability and eligibility checks passed.",
  "approvedAmount": 5000,
  "interestRate": 12,
  "adminEmail": "authorized-admin@example.com"
}
```
For decline, use `decision: "DECLINE"` and a clear reason. Never use payment of the assessment fee as a reason to approve. Never decline or approve automatically solely because a fee was paid.
