import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-terms',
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
            <h1 class="text-2xl font-bold text-slate-900">Terms of Service</h1>
            <p class="text-xs text-slate-400 mt-0.5">Last updated: March 16, 2026</p>
          </div>
        </div>

        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 space-y-6 text-sm text-slate-700 leading-relaxed">

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">1. Acceptance of Terms</h2>
            <p>By accessing or using the Holler application ("Service"), you agree to be bound by these Terms of Service ("Terms").
              If you do not agree to these Terms, you may not use the Service. Holler reserves the right to modify these Terms
              at any time. Continued use of the Service after changes constitutes acceptance of updated Terms.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">2. Eligibility</h2>
            <p>You must be at least 18 years old and legally able to enter into binding contracts to use Holler.
              By creating an account, you represent that the information you provide is accurate, current,
              and complete.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">3. The Holler Platform</h2>
            <p>Holler is a peer-to-peer marketplace connecting neighbors who need help with local tasks ("Posters")
              with neighbors willing to perform those tasks ("Helpers"). <strong>Holler is not an employer of Helpers.</strong>
              We are a technology platform that facilitates connections between users.</p>
            <div class="bg-amber-50 border border-amber-200 rounded-xl p-3 mt-3">
              <p class="text-xs font-semibold text-amber-800">Important: Holler does not employ, supervise, or control
                any Helper. All Helpers are independent contractors and are solely responsible for the quality,
                safety, and legality of their work.</p>
            </div>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">4. User Accounts</h2>
            <ul class="list-disc list-inside space-y-1.5 text-slate-600">
              <li>You are responsible for maintaining the confidentiality of your account credentials.</li>
              <li>You may not create multiple accounts or impersonate another person.</li>
              <li>You must promptly notify us of any unauthorized use of your account.</li>
              <li>We reserve the right to suspend or terminate accounts that violate these Terms.</li>
            </ul>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">5. Posting Tasks</h2>
            <p>When posting a task, you agree that:</p>
            <ul class="list-disc list-inside space-y-1.5 text-slate-600 mt-2">
              <li>The task description is accurate and does not involve illegal activities.</li>
              <li>The offered pay is the amount you are willing to pay upon satisfactory completion.</li>
              <li>You will not discriminate against Helpers based on race, gender, religion, disability,
                or any other protected characteristic.</li>
              <li>Tasks involving hazardous materials, illegal substances, or adult content are strictly prohibited.</li>
            </ul>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">6. Claiming &amp; Completing Tasks</h2>
            <p>When claiming a task as a Helper, you agree that:</p>
            <ul class="list-disc list-inside space-y-1.5 text-slate-600 mt-2">
              <li>You will perform the task to a reasonable standard of quality.</li>
              <li>You are an independent contractor, not an employee of Holler or the Poster.</li>
              <li>You are solely responsible for any tools, equipment, or supplies needed.</li>
              <li>You will check in upon arrival and mark the task as complete when finished.</li>
              <li>You may unclaim a task if you can no longer complete it, but repeated unclaiming may
                result in account restrictions.</li>
            </ul>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">7. Payments</h2>
            <div class="space-y-3">
              <div>
                <h3 class="font-semibold text-slate-800">Processing</h3>
                <p>All payments are processed through Stripe, Inc. By using Holler, you agree to
                  <a href="https://stripe.com/legal" target="_blank" class="text-emerald-600 hover:underline">Stripe's Terms of Service</a>.
                  Holler does not store credit card information.</p>
              </div>
              <div>
                <h3 class="font-semibold text-slate-800">Platform Fees</h3>
                <p>Holler may charge a service fee on transactions. Fee amounts will be clearly disclosed before
                  payment is confirmed. Recurring tasks may receive a 5% discount as indicated in the app.</p>
              </div>
              <div>
                <h3 class="font-semibold text-slate-800">Refunds &amp; Disputes</h3>
                <p>Payment disputes between Posters and Helpers should first be resolved directly between the parties.
                  If a resolution cannot be reached, either party may contact Holler support for mediation.
                  Holler reserves the right to issue refunds at its discretion in cases of fraud or
                  non-performance.</p>
              </div>
            </div>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">8. Taxes</h2>
            <p>Helpers are responsible for reporting and paying all applicable taxes on income earned through Holler.
              As required by U.S. law:</p>
            <ul class="list-disc list-inside space-y-1.5 text-slate-600 mt-2">
              <li>If your annual earnings exceed $600, Stripe will issue a 1099-K tax form.</li>
              <li>You can track your earnings and download a CSV summary in Settings.</li>
              <li>Holler does not provide tax advice. Consult a tax professional for guidance.</li>
            </ul>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">9. User Content</h2>
            <p>By uploading content (photos, descriptions, reviews) to Holler, you:</p>
            <ul class="list-disc list-inside space-y-1.5 text-slate-600 mt-2">
              <li>Grant Holler a non-exclusive, royalty-free license to display, distribute, and use that content
                within the Service (e.g., showing task photos in the Discover feed).</li>
              <li>Confirm that you own or have the right to share such content.</li>
              <li>Agree not to upload content that is offensive, defamatory, or violates any law.</li>
            </ul>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">10. Prohibited Conduct</h2>
            <p>You may not:</p>
            <ul class="list-disc list-inside space-y-1.5 text-slate-600 mt-2">
              <li>Use Holler for any unlawful purpose</li>
              <li>Harass, threaten, or abuse other users</li>
              <li>Post false, misleading, or fraudulent task listings</li>
              <li>Attempt to circumvent payments outside of the Holler platform</li>
              <li>Use automated bots or scripts to access the Service</li>
              <li>Manipulate ratings or reviews</li>
              <li>Share another user's personal information without consent</li>
            </ul>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">11. Limitation of Liability</h2>
            <div class="bg-red-50 border border-red-200 rounded-xl p-3">
              <p class="text-xs text-red-800"><strong>IMPORTANT:</strong> Holler is a platform connecting neighbors.
                We are not responsible for the quality, safety, legality,
                or timeliness of work performed by Helpers. We are not liable for any property damage,
                personal injury, or loss arising from the use of our Service.
                Use Holler at your own risk.</p>
            </div>
            <p class="mt-3">To the maximum extent permitted by law, Holler's total liability to you for all claims
              arising from the Service shall not exceed the amounts paid by you to Holler in the twelve (12)
              months preceding the claim.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">12. Indemnification</h2>
            <p>You agree to indemnify and hold harmless Holler, its officers, directors, employees, and agents
              from any claims, liabilities, damages, or expenses arising from your use of the Service,
              your violation of these Terms, or your violation of any rights of another user.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">13. Termination</h2>
            <p>We may suspend or terminate your account at any time for violations of these Terms
              or for any reason at our sole discretion. You may delete your account at any time
              through Settings. Upon termination, your right to use the
              Service ceases immediately. Provisions relating to intellectual property, limitation of liability,
              and indemnification survive termination.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">14. Dispute Resolution</h2>
            <p>Any disputes arising from these Terms or the Service shall be resolved through binding arbitration
              in Cumberland County, North Carolina, under the rules of the American Arbitration Association.
              You waive any right to participate in a class action lawsuit against Holler.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">15. Governing Law</h2>
            <p>These Terms are governed by the laws of the State of North Carolina, without regard to
              its conflict of law principles.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-slate-900 mb-2">16. Contact Us</h2>
            <p>For questions about these Terms, please contact us:</p>
            <div class="mt-2 bg-slate-50 rounded-xl p-4 text-slate-600">
              <p class="font-semibold text-slate-800">Holler</p>
              <p>Fayetteville, NC</p>
              <p><a href="mailto:legal@hollerapp.com" class="text-emerald-600 hover:underline">legal&#64;hollerapp.com</a></p>
            </div>
          </section>

        </div>
      </div>
    </div>
  `
})
export class TermsComponent {}
