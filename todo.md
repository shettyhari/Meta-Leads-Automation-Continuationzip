# Meta Lead Ads to Google Sheets Automation - TODO

## Database & Schema
- [x] Design and implement database schema for automations, OAuth tokens, field mappings, leads, and error logs
- [x] Create Drizzle schema for: automations, meta_oauth_tokens, google_oauth_tokens, field_mappings, synced_leads, error_logs
- [x] Generate and apply database migrations

## Backend API
- [x] Implement Meta OAuth flow (authorization, token exchange, token refresh)
- [x] Implement Google OAuth flow (authorization, token exchange, token refresh)
- [x] Create automation CRUD procedures (create, read, update, delete, list)
- [x] Implement webhook receiver endpoint for Meta Lead Ads notifications
- [x] Implement lead processing logic (duplicate prevention, field mapping, Google Sheets insertion)
- [x] Create error logging procedure
- [x] Implement webhook verification (Meta challenge-response)
- [ ] Add procedures to fetch Meta Pages and Lead Forms
- [ ] Add procedures to fetch Google Spreadsheets and Worksheets

## Frontend - Home Dashboard
- [x] Create home page showing automation status overview
- [x] Display total leads synced across all automations
- [x] Show recent activity feed with latest synced leads
- [x] Add quick-start CTA for new users

## Frontend - Setup Wizard
- [x] Create multi-step setup wizard component
- [x] Step 1: Meta app configuration and OAuth connection
- [x] Step 2: Select Facebook Page and Lead Form
- [x] Step 3: Google account connection and OAuth
- [x] Step 4: Select Google Spreadsheet and Worksheet
- [x] Step 5: Field mapping configuration
- [x] Step 6: Webhook verification and completion

## Frontend - Automation Settings
- [ ] Create automation settings/details page
- [ ] Display current automation configuration
- [ ] Allow editing of field mappings
- [ ] Show webhook URL and verification status
- [ ] Provide option to pause/resume automation
- [ ] Allow deletion of automation

## Frontend - Leads Table
- [x] Create leads table view showing all synced leads
- [x] Display columns: Lead ID, Name, Email, Phone, Submission Date, Lead Status, Lead Temperature
- [ ] Add filtering by automation, status, and date range
- [x] Add search functionality
- [x] Add pagination or infinite scroll

## Frontend - Error Log
- [x] Create error log page
- [x] Display all failed lead sync attempts
- [x] Show timestamp, error message, and raw payload for each error
- [ ] Add filtering by automation and date range
- [ ] Add search functionality
- [ ] Allow clearing error logs

## Real-time Lead Processing
- [ ] Implement webhook handler to receive Meta Lead Ads notifications
- [ ] Parse leadgen_id from webhook payload
- [ ] Fetch lead details from Meta Graph API
- [ ] Check for duplicate leads (by Lead ID)
- [ ] Map lead fields to Google Sheet columns
- [ ] Insert lead into Google Sheets with default status/temperature
- [ ] Log any errors during processing

## Styling & Polish
- [x] Define elegant color palette and typography
- [x] Implement consistent spacing and layout system
- [x] Add smooth animations and transitions
- [x] Ensure responsive design across all devices
- [x] Add loading states and skeleton screens
- [x] Implement comprehensive error handling UI
- [x] Add success/confirmation messages

## Testing & Deployment
- [ ] Write unit tests for critical procedures
- [ ] Test complete automation flow end-to-end
- [ ] Test webhook receiver with Meta test tool
- [ ] Test duplicate prevention logic
- [ ] Test error logging and display
- [ ] Verify all OAuth flows work correctly
- [ ] Test on multiple devices/browsers
- [ ] Create checkpoint and prepare for deployment
