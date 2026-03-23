import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-privacy-policy',
  standalone: true,
  imports: [RouterModule, MatIconModule],
  template: `
    <div class="min-h-screen bg-slate-50">
      <div class="max-w-2xl mx-auto px-4 py-8 pb-28">

        <div class="flex items-center gap-3 mb-8">
          <a routerLink="/settings" class="p-2 -ml-2 rounded-full hover:bg-slate-100 transition-colors text-slate-500">
            <mat-icon>arrow_back</mat-icon>
          </a>
          <div>
            <h1 class="text-2xl font-bold text-slate-900">Privacy Policy</h1>
            <p class="text-xs text-slate-400 mt-0.5">Last updated: March 16, 2026</p>
          </div>
        </div>

        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 space-y-6 text-sm text-slate-700 leading-relaxed">

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">1. Introduction</h2>
            <p>Holler ("we," "us," or "our") operates the Holler mobile and web application (the "Service").
              This Privacy Policy explains how we collect, use, disclose, and safeguard your personal information when
              you use our Service. By using Holler, you consent to the practices described in this policy.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">2. Information We Collect</h2>
            <div class="space-y-3">
              <div>
                <h3 class="font-semibold text-slate-800">Account Information</h3>
                <p>When you create an account, we collect your name, email address, profile photo (via Google Sign-In),
                  and neighborhood selection within Fayetteville, NC.</p>
              </div>
              <div>
                <h3 class="font-semibold text-slate-800">Location Data</h3>
                <p>We collect your approximate location to match you with nearby tasks and helpers. This includes
                  your selected neighborhood and, with your permission, GPS coordinates for the "Use My Location" feature.
                  We do not continuously track your location in the background.</p>
              </div>
              <div>
                <h3 class="font-semibold text-slate-800">Task &amp; Transaction Data</h3>
                <p>We store information about tasks you post or claim, including descriptions, photos, category,
                  offered pay amounts, status updates, ratings, and chat messages exchanged between posters and helpers.</p>
              </div>
              <div>
                <h3 class="font-semibold text-slate-800">Payment Information</h3>
                <p>Payments are processed by Stripe, Inc. We do not store your credit card number or bank account details.
                  Stripe's use of your personal information is governed by
                  <a href="https://stripe.com/privacy" target="_blank" class="text-emerald-600 hover:underline">Stripe's Privacy Policy</a>.
                  We receive transaction confirmation data (amounts, dates) for earnings tracking and tax document generation.</p>
              </div>
              <div>
                <h3 class="font-semibold text-slate-800">Photos</h3>
                <p>When you upload task photos or completion photos, these images are stored on our servers and
                  associated with the relevant task. Photos are visible to other users involved in the task.</p>
              </div>
              <div>
                <h3 class="font-semibold text-slate-800">Device &amp; Usage Data</h3>
                <p>We automatically collect device type, browser version, IP address, pages visited,
                  and interaction patterns to improve the Service and troubleshoot issues.</p>
              </div>
            </div>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">3. How We Use Your Information</h2>
            <ul class="list-disc list-inside space-y-1.5 text-slate-600">
              <li>To operate and improve the Holler platform</li>
              <li>To match tasks with nearby helpers based on location and preferences</li>
              <li>To process payments and generate tax documents (1099-K)</li>
              <li>To send notifications about task status updates, messages, and scheduled reminders</li>
              <li>To enforce our Terms of Service and prevent fraud</li>
              <li>To comply with legal obligations (e.g., tax reporting to the IRS)</li>
              <li>To respond to your support requests and feedback</li>
            </ul>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">4. Information Sharing</h2>
            <p>We do not sell your personal information. We share data only in these circumstances:</p>
            <ul class="list-disc list-inside space-y-1.5 text-slate-600 mt-2">
              <li><strong>With other Holler users:</strong> Your name, neighborhood, rating, and profile visibility settings
                are shared with other users to facilitate trust in the marketplace.</li>
              <li><strong>With Stripe:</strong> Payment processing data is shared with Stripe to complete transactions.</li>
              <li><strong>Legal compliance:</strong> We may disclose information if required by law, subpoena,
                or government request.</li>
              <li><strong>Safety:</strong> We may share information to prevent fraud, abuse, or threats to safety.</li>
            </ul>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">5. Data Security</h2>
            <p>We implement industry-standard security measures including encrypted data transmission (HTTPS),
              secure authentication via Firebase Authentication, and access controls on our servers.
              However, no method of electronic storage is 100% secure, and we cannot guarantee absolute security.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">6. Data Retention</h2>
            <p>We retain your account information for as long as your account is active. Task and transaction data
              is retained for a minimum of 7 years for tax compliance purposes. You may request deletion of your
              account and associated personal data through the Settings page.
              Some data may be retained as required by law.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">7. Your Rights</h2>
            <p>Depending on your location, you may have the right to:</p>
            <ul class="list-disc list-inside space-y-1.5 text-slate-600 mt-2">
              <li>Access the personal data we hold about you</li>
              <li>Request correction of inaccurate data</li>
              <li>Request deletion of your account and data</li>
              <li>Opt out of non-essential notifications via Settings</li>
              <li>Export your earnings data via CSV download</li>
            </ul>
            <p class="mt-2">To exercise these rights, visit Settings or contact us at
              <a href="mailto:privacy@hollerapp.com" class="text-emerald-600 hover:underline">privacy&#64;hollerapp.com</a>.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">8. Children's Privacy</h2>
            <p>Holler is not intended for users under the age of 18. We do not knowingly collect personal information
              from children. If we become aware that we have collected data from a minor, we will promptly delete it.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">9. Changes to This Policy</h2>
            <p>We may update this Privacy Policy from time to time. We will notify you of material changes
              through the app or via email. Your continued use of Holler after changes constitutes acceptance
              of the updated policy.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">10. Contact Us</h2>
            <p>If you have questions about this Privacy Policy, please contact us:</p>
            <div class="mt-2 bg-slate-50 rounded-xl p-4 text-slate-600">
              <p class="font-semibold text-slate-800">Holler</p>
              <p>Fayetteville, NC</p>
              <p><a href="mailto:privacy@hollerapp.com" class="text-emerald-600 hover:underline">privacy&#64;hollerapp.com</a></p>
            </div>
          </section>

        </div>
      </div>
    </div>
  `
})
export class PrivacyPolicyComponent {}
