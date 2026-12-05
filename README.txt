LAWRENCE & LUCY WEDDING FUNDRAISER — STARTER WEBSITE

This is a deployable starter project, not a live website yet. It uses manual data entry only; there is no M-Pesa integration.

FILES
- index.html / style.css / app.js: mobile-friendly website
- schema.sql: Supabase database schema and access policies
- config.example.js: copy to config.js and add your Supabase project URL and anon/public key

FREE SETUP OVERVIEW
1. Create a free Supabase project at https://supabase.com/.
2. In Supabase Authentication, create the user bahatiouko@gmail.com and set the password privately.
3. Open Supabase SQL Editor and run schema.sql.
4. In Authentication > Users, copy the new user's UUID. Replace PASTE_AUTH_USER_UUID_HERE in the final commented SQL statement in schema.sql, remove the leading --, and run it. This grants that account administrator access.
5. Copy config.example.js to config.js and enter the Supabase Project URL and anon/public key from Project Settings > API.
6. Deploy the folder to a static host such as GitHub Pages. Keep config.js alongside index.html.
7. Share the public website URL. Visitors see aggregate totals only; authenticated admins can see names and enter pledges/payments.

SECURITY NOTES
- Never put a Supabase service_role key in this website.
- The browser anon key is public by design; Row Level Security policies protect private records.
- Add another administrator only by creating their Auth user and inserting their UUID/email into public.admins.
- Keep admin email/password private. Enable email confirmation and use a strong unique password.
- This starter has no public contributor list and no payment gateway.

INITIAL BASELINE
The public dashboard starts from database records, not hard-coded totals. To match the currently shared baseline, add pledges totalling KSh 205,000 and payment records totalling KSh 86,000, or enter the full itemised list through the admin panel. Avoid adding totals as a single anonymous record if you need individual balances later.
