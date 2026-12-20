# MySQL version

This copy replaces MongoDB with MySQL (mysql2). All features of the Mongo version (v7-v16) are included. See GODADDY-MYSQL-GUIDE.md.

# Dec 18 changes (v7)
1. Legal: first checkbox is now "Age and Authority Acknowledgment Clause" (page /legal/age-authority, 7 languages) + new "I am 18+" checkbox. Terms/Agreement checkbox removed (agreement is still signed by typed name).
2. Project page image replaced (public/hero/solara-project.jpg).
3. Zelle email: payments@solaraglobal.us (ZELLE_EMAIL env on Render must be removed or set to this).
4. PayPal removed (Bank Wire, Crypto, Zelle). Old PayPal records still show a label.
5. Admin: "Confirm payment" shows the investor's amount and asks for the amount actually received; if different, the received amount is recorded.
6. Admin: Delete investor, Resend setup link, "Delete all test data" (type DELETE ALL), Admin Team page (add/remove admins), My Account (profile + change password) for admin and investors.
7. Login notification email to LOGIN_NOTIFY_EMAIL (info@solaraglobal.us) - needs working email (RESEND_API_KEY or SMTP_*).
8. First admin: set ADMIN_EMAIL + ADMIN_PASSWORD on Render (created at startup if missing).
9. Phone (312) 291-1787 + WhatsApp icon in footer and Contact page.
10. "enquiries" -> "inquiries".
11. Auto sign-out after 10 min of no activity (warning in last minute).
12. Money is always $ (USD) in all languages (Money component + CurrencyFixer); calculator summary fixed for translated pages (Live/Money components).

# Dec 19 changes (v8)
- Checkout: separate checkbox "I have read and accept the Investment Agreement" (links /legal/agreement); also in the signed PDF.
- Admin: Manage Investors has Funded / Repayment columns, filter (All / Funded / Never funded) and "Clean up: accounts that never funded" (older than N days, type DELETE UNFUNDED).
- Admin: new Payouts page (sorted by payout date, filters, repayment method + details, Mark as paid / Undo).
- Investors choose Repayment method (Bank wire / Crypto / Zelle + details) in My Account; admin sees it on Investors, investor detail and Payouts.
- Inquiries from the Contact form are emailed to ADMIN_NOTIFY_EMAIL / SUPPORT_EMAIL (default info@solaraglobal.us) with Reply-To = visitor.

## Dec 20 (v9)
- Header: "Investor login" button now always shows on laptop/desktop (before, it was hidden until the server answered, so it looked missing when the API was slow or asleep).
- Login and all forms: if the server cannot be reached, a clear message is shown ("The server is not reachable right now...") instead of "Request failed".
- Admin > Manage Investors: "Clean up accounts that never funded" now defaults to 14 days and cannot be set below 14 (checked in the website and in the API).
- Removed the "Delete all investors and test data" master button and its API route (/api/admin/purge). Deleting a single investor (Delete button on each row) is unchanged.
- Website: /api/* is now forwarded by a small proxy (apps/web/src/app/api/[...path]/route.ts) that reads API_URL when each request arrives, instead of when the site is built. Fixes "Could not reach the server" on GoDaddy, where the secret is not available at build time. next.config.mjs no longer has the build-time rewrite.

## Dec 20 (v11)
- Admin > Manage Investors: new "+ Add investor" form. The admin enters name, email, phone, country, address and, optionally, an investment (amount, plan, payment method, "Paid" or "Waiting for payment", start date). The investor gets the "Create your password" email; if the email service is not set up, the password link is shown on screen so the admin can pass it on. API: POST /api/admin/investors. Investments entered by hand carry no online e-signature, so no signed-agreement PDF is created (upload it under Documents if needed).

## Dec 20 (v12)
- Zelle address is now fixed in the code to payments@solaraglobal.us (the ZELLE_EMAIL setting on the host is no longer used, so an old value left there can never show on the site or in emails).
- Welcome email: every brand-new investor account now receives a separate "Welcome to Solara Global" email (the CEO letter, the investor ID and the link to create the password) when they sign up. The "Investment registered" email keeps the payment instructions. Investors added by an admin get the same welcome email.
- Admin Overview: each item in "Latest inquiries" now has a Delete button (asks for confirmation; recorded in the audit log). Only the 5 newest inquiries are shown, so after deleting one the next older one appears.
- Signed agreement now reaches the team: the "New investment" notification email carries the signed agreement PDF as an attachment, and Admin → View Transactions has a new "Agreement" column with a Download PDF link for every investment.

## Dec 20 (v15) – Referrals for the admin
- New Admin → Referrals page: every investment made with a referral code, grouped by the person who referred (name, investor ID, code, how they want to be paid). Shows who is owed the $30 bonus (only once the referred investor's payment is confirmed), the total still to pay, "Mark paid" / "Mark all as paid" / "Undo", and filters: To pay, Waiting for the investor to pay, Already paid, Everything.
- API: GET /api/admin/referrals and POST /api/admin/referrals/:id/mark-paid (bonus amount is the constant REFERRAL_BONUS = 30 in routes/admin.ts). Investment got referralBonusPaidAt / referralBonusPaidBy. Marking is recorded in the audit log.

## Dec 20 (v16) – client's list of changes
- Wire details: new "Account Name: Solara Global Inc" row under Bank Name in all three wire sections (page and email).
- Referral program note now reads "Get $30 credited to your account, or sent by Zelle or crypto transfer, for every active investor you refer." (Arabic and Urdu wording added).
- Investor portal → Referral program: the investment payment status and the referral bonus are now separate columns ("Not yet earned" / "Earned · being paid out" / "Paid · date"), plus two new counters: Bonus earned and Bonus paid to you. The admin marks a bonus paid on Admin → Referrals (v15).
- Urdu: payment method buttons (Bank Wire, Cryptocurrency Payment, Zelle) and the referral program texts now have Urdu wording (new file content/ur.ts, used by <T> when Urdu is selected).
- Arabic/Urdu: phone number is shown left-to-right (+1 (312) 291-1787) in the Contact page and the footer.
- "Ask AI" button: now shows "منصتنا الذكية" in Arabic and Urdu and is no longer re-translated by Google.
- Arabic: "$30 Referral Program" is now "برنامج المكافآت 30 دولار" (portal menu, portal home quick link and page title).
