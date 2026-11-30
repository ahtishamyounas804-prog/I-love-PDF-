import React, {useState} from 'react';
import {Check, ShieldCheck, Smartphone, Monitor, Building2, Sparkles, X} from 'lucide-react';
import {ModalType} from './Navbar';

interface ModalsProps {
  modal: ModalType;
  onClose: () => void;
  onAuthSuccess: (email: string) => void;
  onUpgradeSuccess: () => void;
  onSelectTool: (toolId: string) => void;
}

export const Modals: React.FC<ModalsProps> = ({
  modal,
  onClose,
  onAuthSuccess,
  onUpgradeSuccess,
  onSelectTool,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [annual, setAnnual] = useState(true);

  if (!modal) return null;

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@') || password.length < 4) {
      setError('Enter a valid email address and a password of at least 4 characters.');
      return;
    }
    setError('');
    onAuthSuccess(email.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-[540px] bg-white rounded-2xl border border-[#E6E6EC] shadow-2xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 p-2 rounded-lg text-[#6E6E78] hover:text-[#33333B] hover:bg-[#F5F5FA] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {(modal === 'login' || modal === 'signup') && (
          <div>
            <h2 className="text-2xl font-bold text-[#33333B]">
              {modal === 'login' ? 'Login to your account' : 'Create your free account'}
            </h2>
            <p className="mt-1.5 text-sm text-[#6E6E78]">
              Save custom PDF workflows, access recent documents, and manage preferences.
            </p>
            <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="auth-email" className="block text-sm font-semibold text-[#33333B] mb-1">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCDCE4] focus:border-[#E5322D] focus:outline-none text-sm"
                />
              </div>
              <div>
                <label htmlFor="auth-pass" className="block text-sm font-semibold text-[#33333B] mb-1">
                  Password
                </label>
                <input
                  id="auth-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 4 characters"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCDCE4] focus:border-[#E5322D] focus:outline-none text-sm"
                />
              </div>
              {error && <p className="text-sm text-[#E5322D] font-medium">{error}</p>}
              <button
                type="submit"
                className="w-full py-3 bg-[#E5322D] hover:bg-[#C92420] text-white font-bold rounded-lg transition-colors cursor-pointer"
              >
                {modal === 'login' ? 'Log in' : 'Sign up'}
              </button>
            </form>
          </div>
        )}

        {modal === 'premium' && (
          <div>
            <h2 className="text-2xl font-bold text-[#33333B]">Get more with Premium</h2>
            <p className="mt-1.5 text-sm text-[#6E6E78]">
              Unlock unlimited batch sizes, offline desktop apps, OCR, and custom workflows.
            </p>

            <div className="mt-5 inline-flex items-center p-1 bg-[#F5F5FA] rounded-lg">
              <button
                type="button"
                onClick={() => setAnnual(true)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  annual ? 'bg-white text-[#33333B] shadow-xs' : 'text-[#6E6E78]'
                }`}
              >
                Annual (Save 42%)
              </button>
              <button
                type="button"
                onClick={() => setAnnual(false)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  !annual ? 'bg-white text-[#33333B] shadow-xs' : 'text-[#6E6E78]'
                }`}
              >
                Monthly
              </button>
            </div>

            <div className="mt-5 p-5 rounded-xl border border-amber-200 bg-amber-50/50">
              <div className="flex items-baseline justify-between">
                <span className="text-lg font-bold text-[#33333B]">Premium Plan</span>
                <span className="text-2xl font-extrabold text-[#33333B] tabular-nums">
                  {annual ? '$4 / mo' : '$7 / mo'}
                </span>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-[#4E4E58]">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#74B83A] shrink-0" />
                  Full access to all 32 PDF tools with no file limits
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#74B83A] shrink-0" />
                  Work offline with iLovePDF Desktop for Mac &amp; Windows
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#74B83A] shrink-0" />
                  OCR, PDF/A archival export, and automated Workflows
                </li>
              </ul>
              <button
                type="button"
                onClick={() => {
                  onUpgradeSuccess();
                  onClose();
                }}
                className="mt-5 w-full py-3 bg-[#E5322D] hover:bg-[#C92420] text-white font-bold rounded-lg transition-colors cursor-pointer"
              >
                Activate Premium Workspace
              </button>
            </div>
          </div>
        )}

        {(modal === 'desktop' || modal === 'mobile' || modal === 'business' || modal === 'iloveimg' || modal === 'security' || modal === 'faq') && (
          <div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-[#F5F5FA] flex items-center justify-center text-[#E5322D]">
                {modal === 'desktop' && <Monitor className="w-5 h-5" />}
                {modal === 'mobile' && <Smartphone className="w-5 h-5" />}
                {modal === 'business' && <Building2 className="w-5 h-5" />}
                {modal === 'iloveimg' && <Sparkles className="w-5 h-5" />}
                {(modal === 'security' || modal === 'faq') && <ShieldCheck className="w-5 h-5" />}
              </div>
              <h2 className="text-xl font-bold text-[#33333B]">
                {modal === 'desktop' && 'iLovePDF Desktop'}
                {modal === 'mobile' && 'iLovePDF Mobile App'}
                {modal === 'business' && 'iLovePDF for Business'}
                {modal === 'iloveimg' && 'iLoveIMG Image Suite'}
                {modal === 'security' && 'Security & Privacy Standards'}
                {modal === 'faq' && 'Frequently Asked Questions'}
              </h2>
            </div>

            <div className="space-y-3 text-sm text-[#4E4E58] leading-relaxed">
              {modal === 'desktop' && (
                <p>
                  Process confidential PDFs offline directly on Windows and macOS without uploading sensitive files. Right now in your browser, all core PDF operations (Merge, Split, Compress, Rotate, Watermark, Crop) also run locally in browser memory.
                </p>
              )}
              {modal === 'mobile' && (
                <p>
                  Scan documents, sign contracts, and convert photos to PDF on iOS and Android. Try our browser Scan to PDF or JPG to PDF tools right away.
                </p>
              )}
              {modal === 'business' && (
                <p>
                  Centralize team billing, SSO access, and standardized PDF/A archival workflows across Legal, Finance, and Operations departments.
                </p>
              )}
              {modal === 'iloveimg' && (
                <p>
                  Need quick image-to-PDF or PDF-to-JPG workflows? Launch our built-in image converters immediately from your browser.
                </p>
              )}
              {modal === 'security' && (
                <p>
                  Your files stay private: PDF merging, splitting, compression, rotation, cropping, watermarking, and redaction run directly inside your browser using local WebAssembly/JS memory with zero third-party file retention.
                </p>
              )}
              {modal === 'faq' && (
                <div className="space-y-2.5">
                  <p>
                    <strong>Are these PDF tools free?</strong> Yes, every core PDF tool works right in your browser with instant sample PDFs or your own files.
                  </p>
                  <p>
                    <strong>Can I chain multiple operations?</strong> Yes! After processing any PDF, click a follow-up tool button or open Create a workflow.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-semibold text-[#33333B] border border-[#DCDCE4] rounded-lg hover:bg-[#F5F5FA] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSelectTool(modal === 'mobile' ? 'scan-to-pdf' : modal === 'iloveimg' ? 'jpg-to-pdf' : 'merge-pdf');
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#E5322D] hover:bg-[#C92420] rounded-lg cursor-pointer"
              >
                Open Tool Now
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
