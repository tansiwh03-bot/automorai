const Terms = () => {
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white px-6 py-16">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">Terms of Service</h1>
        <p className="text-gray-500 text-sm mb-10">Last updated: December 2026</p>

        <div className="space-y-8 text-gray-300 leading-relaxed">
          <section>
            <h2 className="text-xl font-semibold text-white mb-2">1. The service</h2>
            <p>
              Automorai ("we", "us") gives businesses an online store website, a dashboard for
              products, orders and delivery, AI replies on the website chat, Facebook Messenger
              and WhatsApp, and tools to connect marketing tracking such as the Meta Pixel and
              Google Analytics. By creating an account or using Automorai you agree to these terms.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-2">2. Your account</h2>
            <p>
              You must give correct information, keep your password safe and are responsible for
              everything done with your account. You must be allowed to act for the business and
              for any Facebook Page, ad account, WhatsApp number or courier account you connect.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-2">3. Plans and payment</h2>
            <p>
              Paid plans are billed monthly in advance as shown on our website. Payment is made
              manually (for example bKash or Nagad) and activates the plan after we confirm it.
              Plans do not renew automatically; we remind you before the paid period ends. Paid
              amounts are not refunded for a partly used month, unless the law requires it.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-2">4. Acceptable use</h2>
            <p className="mb-2">You must not use Automorai to:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>sell illegal, counterfeit or prohibited products, or mislead customers</li>
              <li>send spam or messages people did not ask for</li>
              <li>break the rules of Meta (Facebook, Instagram, WhatsApp), Google or any courier you connect</li>
              <li>try to access another business's data or attack the service</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-2">5. Facebook, Meta Pixel and other connected services</h2>
            <p>
              When you connect Facebook, WhatsApp, a courier, WooCommerce or a custom domain, you
              give us permission to use that connection only to provide the features you turned
              on. A Meta Pixel created through "Connect with Facebook" is created in your own ad
              account and belongs to you. We never create, change or pay for ads. You can remove
              any connection at any time. Those services have their own terms, and we are not
              responsible for their outages or decisions (for example a restricted ad account).
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-2">6. Your content and your customers</h2>
            <p>
              You own your products, texts, images and order data. You give us permission to
              store and show them only to run your store. You are responsible for your products,
              prices, delivery and for telling your customers how their data is used. AI replies
              are generated automatically and can be wrong; please check important answers.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-2">7. Availability and liability</h2>
            <p>
              We work to keep Automorai running, but we do not promise it will be free of errors
              or interruptions. To the extent the law allows, our total liability for any claim is
              limited to the amount you paid us in the last three months.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-2">8. Ending the service</h2>
            <p>
              You can stop using Automorai at any time and ask us to delete your account. We may
              suspend an account that breaks these terms. If a plan is not renewed, your store may
              be paused; your data is kept for a reasonable time so you can come back or ask for
              deletion.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-2">9. Changes and law</h2>
            <p>
              We may update these terms and will show the new date on this page. These terms are
              governed by the laws of Bangladesh. See also our{" "}
              <a href="/privacy" className="text-purple-400 hover:underline">Privacy Policy</a>.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-2">10. Contact</h2>
            <p>
              Questions:{" "}
              <a href="mailto:info@automorai.com" className="text-purple-400 hover:underline">info@automorai.com</a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Terms;
