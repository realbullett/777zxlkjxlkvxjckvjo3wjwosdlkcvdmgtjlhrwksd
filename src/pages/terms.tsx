import { useNavigate } from "react-router-dom";
import SEO from "../components/SEO";
import Logo from "../components/Logo";
import SireBackdrop from "../components/SireBackdrop";

export default function TermsPage() {
  const navigate = useNavigate();
  return (
    <div className="relative isolate min-h-screen">
      <SEO title="sire.lol — terms of service" description="terms of service for sire.lol — rules and guidelines." path="/terms" />
      <SireBackdrop quiet />
      <div className="relative px-6 py-12 max-w-[calc(68ch+6rem)] mx-auto">
        <div className="flex items-center justify-between mb-10">
          <button onClick={() => navigate("/")} className="hover:opacity-70 transition-opacity">
            <Logo ClassName="h-7 w-7" />
          </button>
          <button onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate("/"))} className="text-sm text-white/55 hover:text-white/70 transition-colors">
            go back
          </button>
        </div>
        <div className="sl-surface rounded-[20px] p-6 md:p-12">
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tighter text-white mb-2">Terms of Service</h1>
          <p className="text-sm text-white/55 mb-10">Last updated: July 2026</p>

          <div className="space-y-8 text-sm text-white/60 leading-relaxed">
            <section>
              <h2 className="text-base font-semibold text-white mb-3">Acceptance of Terms</h2>
              <p>By accessing or using sire.lol, you agree to be bound by these Terms of Service. If you do not agree with any part of these terms, you may not use the service.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-white mb-3">Account Registration</h2>
              <p>You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. You must provide accurate and complete information when creating an account.</p>
              <p className="mt-2">You may not create multiple accounts for abusive purposes, impersonate others, or use the service for any illegal or unauthorized activity.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-white mb-3">User Content</h2>
              <p>You retain ownership of all content you upload to sire.lol, including images, videos, text, and links. By uploading content, you grant sire.lol a worldwide, nonexclusive license to display and distribute your content on the platform.</p>
              <p className="mt-2">You represent and warrant that your content does not violate any third party rights or applicable laws. We reserve the right to remove any content that violates these terms.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-white mb-3">Prohibited Conduct</h2>
              <p>You agree not to use sire.lol for any unlawful purpose or in violation of any applicable laws. Prohibited activities include uploading malicious code, engaging in spam, harvesting user data, and distributing harmful or misleading content.</p>
              <p className="mt-2">We reserve the right to suspend or terminate accounts engaged in prohibited conduct without prior notice.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-white mb-3">Service Availability</h2>
              <p>We strive to provide reliable service but do not guarantee uninterrupted availability. sire.lol may be temporarily unavailable for maintenance, updates, or due to factors beyond our control.</p>
              <p className="mt-2">We reserve the right to modify, suspend, or discontinue any aspect of the service at any time.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-white mb-3">Limitation of Liability</h2>
              <p>sire.lol and its operators are not liable for any direct, indirect, incidental, or consequential damages arising from your use of the service. This includes loss of data, revenue, or business opportunities.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-white mb-3">Changes to Terms</h2>
              <p>We may revise these terms at any time. Continued use of the service after changes are posted constitutes acceptance of the new terms. We will notify users of material changes through the platform or via email.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-white mb-3">Contact</h2>
              <p>For questions about these terms, please reach out on our Discord server.</p>
              <a href="https://discord.gg/Ve5wsrfMhX" target="_blank" rel="noopener noreferrer" className="inline-block mt-2 text-blue-400 hover:text-blue-300 transition-colors">
                discord.gg/Ve5wsrfMhX
              </a>
            </section>
          </div>
        </div>
        <footer className="mt-10 text-center">
          <p className="text-xs font-semibold text-white/55">&copy; 2026 sire.lol refined identity</p>
        </footer>
      </div>
    </div>
  );
}
