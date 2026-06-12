export default function Privacy() {
  return (
    <div className="min-h-screen bg-white py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Privacy Policy</h1>
        <p className="text-sm text-gray-500 mb-8">Last updated: June 13, 2026</p>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-3">1. Overview</h2>
          <p className="text-gray-600 leading-relaxed">
            Business Leads Tarzan ("we", "us", or "our") operates a Meta Lead Ads to Google Sheets
            automation service. This Privacy Policy explains what data we collect, how we use it,
            and your rights regarding that data.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-3">2. Data We Collect</h2>
          <ul className="list-disc list-inside text-gray-600 space-y-2">
            <li>Your email address and account credentials for login</li>
            <li>Meta (Facebook) OAuth access tokens to retrieve lead data from your Pages</li>
            <li>Google OAuth access tokens to write data to your Google Sheets</li>
            <li>Lead data submitted by users through your Facebook Lead Ads forms</li>
            <li>Automation configuration settings you create within the app</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-3">3. How We Use Your Data</h2>
          <ul className="list-disc list-inside text-gray-600 space-y-2">
            <li>To authenticate your account and maintain your session</li>
            <li>To retrieve lead form submissions from your Meta Pages via the Facebook Graph API</li>
            <li>To write lead data into Google Sheets spreadsheets you specify</li>
            <li>To send you notifications about automation status</li>
          </ul>
          <p className="text-gray-600 mt-3">
            We do not sell, share, or rent your data or your leads' data to any third parties.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-3">4. Data Retention</h2>
          <p className="text-gray-600 leading-relaxed">
            Lead data is stored only as long as needed to deliver the automation service. You may
            delete your account and all associated data at any time by contacting us. OAuth tokens
            are stored securely and can be revoked at any time through your Meta or Google account
            settings.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-3">5. User Data Deletion</h2>
          <p className="text-gray-600 leading-relaxed">
            You can request deletion of all your data at any time. To delete your data:
          </p>
          <ul className="list-disc list-inside text-gray-600 space-y-2 mt-2">
            <li>Log in to your account and delete all automations</li>
            <li>Revoke app access from your Facebook settings at{" "}
              <a href="https://www.facebook.com/settings?tab=applications" className="text-blue-600 underline" target="_blank" rel="noreferrer">
                facebook.com/settings → Apps
              </a>
            </li>
            <li>Contact us at the email below to request full account deletion</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-3">6. Security</h2>
          <p className="text-gray-600 leading-relaxed">
            All data is transmitted over HTTPS. OAuth tokens are stored encrypted. We follow
            industry-standard security practices to protect your information.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-3">7. Contact</h2>
          <p className="text-gray-600 leading-relaxed">
            For privacy questions or data deletion requests, contact the app administrator through
            your organization's designated contact.
          </p>
        </section>

        <div className="border-t pt-6 text-sm text-gray-400">
          &copy; 2026 Business Leads Tarzan. All rights reserved.
        </div>
      </div>
    </div>
  );
}
