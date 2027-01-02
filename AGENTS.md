# Project architecture
- Staff Excel validation lives in `supabase/functions/_shared/staff-import.ts` and is reused by the browser and invitation handler, so facility role and file rules stay consistent.
- Staff invitation accounts are created only by a server handler after checking the caller's approved facility-admin role and active organization; passwords are chosen through authentication email invitations, never spreadsheets.
- Facility registration uses a public server handler with fixed pending status and facility-admin assignment; signup metadata never grants roles or organization access. This prevents public privilege escalation.
- Facility registration documents are private storage paths, opened with short-lived signed links by authorized administrators, to protect commercial and licensing records.
