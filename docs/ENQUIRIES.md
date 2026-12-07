# Website enquiries

The static pages work with email drafts until both server-side Vercel environment variables are set. Never commit credentials or put them in client JavaScript.

- RESEND_API_KEY is a send-only API key for Resend.
- ENQUIRY_FROM is a sender on a verified domain, for example Website <website@industrialsupplies.ae> after verification.

Use a separate Preview configuration. Verify the sales and careers inboxes with their owner before enabling delivery. Redeploy after adding variables. GET /api/enquiry should return {"ready":true}. That checks configuration presence only. Check a controlled test in the provider dashboard before enabling Production. Use Vercel Firewall to rate limit POST /api/enquiry and enable abuse monitoring before public launch.

Files are transmitted to the email provider. No separate file store is used. Up to three PDF, PNG, JPG or XLSX files, 3 MB combined. Format checks are basic and do not scan for malware. Treat incoming files as untrusted. Email drafts need manual attachments. The RFQ list stays on the device.

Run node --test docs/enquiry.test.cjs to check request handling with a mocked delivery service.
