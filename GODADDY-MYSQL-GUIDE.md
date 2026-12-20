# Solara Global – MySQL version (everything on GoDaddy Node.js)

No MongoDB, Render or Vercel is needed. The API and the website both run on GoDaddy Node.js hosting; data lives in GoDaddy Managed MySQL.

## API app (apps/api)
Build: `npm install && npm run build` – Start: `npm start` (runs `node dist/index.js`).
Secrets: DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME (GoDaddy fills these when MySQL is attached; DB_SSL=true only if required),
WEB_URL (final website address), JWT_ACCESS_SECRET, JWT_REFRESH_SECRET (32+ random characters), ADMIN_EMAIL, ADMIN_PASSWORD,
ADMIN_NOTIFY_EMAIL, LOGIN_NOTIFY_EMAIL, SUPPORT_EMAIL, MAIL_FROM, RESEND_API_KEY (or SMTP_*).
Tables are created automatically on first start. Check `/api/health` -> `{"ok":true,"db":true}`.

## Website app (apps/web)
Only secret: API_URL = address of the API app (no trailing slash).

## Git branches
`git subtree push --prefix apps/api origin godaddy-api` and `git subtree push --prefix apps/web origin godaddy-web`.

Old MongoDB data is not copied automatically; this is a fresh database.
