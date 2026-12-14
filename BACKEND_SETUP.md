# Messages and notifications backend

The static site uses Vercel Functions (`/api`) with Supabase Postgres storage. Customer messages are private and can be reviewed from `admin.html`. Published notices appear in the customer Notifications page. The admin inbox includes call and WhatsApp links to the business at **+91 96241 71496** and a WhatsApp reply link for each sender.

## One-time setup

1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in its SQL Editor.
2. In the Vercel project settings, add these server environment variables for Production (and Preview if needed):
   - `SUPABASE_URL`: the project URL.
   - `SUPABASE_SECRET_KEY`: create or copy the server-only secret key (`sb_secret_...`). Never put it in HTML or `js/` files. The older `service_role` key can also be used as `SUPABASE_SERVICE_ROLE_KEY` if your Supabase project only shows legacy keys.
   - `ADMIN_API_KEY`: a long random secret used to open the private admin page.
3. Redeploy the site after saving the variables. The project must be deployed on Vercel for `/api` functions to run; local static file preview does not run these functions.
4. Open `/admin.html`, enter `ADMIN_API_KEY`, and use the Messages and Notifications panels.

Public website visitors can submit a message and see published notices. They cannot read the private inbox or publish notices. The inbox secret is kept in session storage in that browser tab and cleared when the tab session ends; only enter it on this website's own domain.

WhatsApp buttons open a chat in WhatsApp; they do not send automated WhatsApp notifications. Automatic outbound WhatsApp messages need a WhatsApp Business Platform account and approved API credentials/template, which are not present in this project.
