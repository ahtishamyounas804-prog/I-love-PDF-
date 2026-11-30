import React, {useState} from 'react';
import {Globe, ChevronDown} from 'lucide-react';
import {ModalType} from './Navbar';

interface FooterProps {
  onSelectHome: () => void;
  onSelectTool: (toolId: string) => void;
  onOpenModal: (modal: ModalType) => void;
}

export const Footer: React.FC<FooterProps> = ({
  onSelectHome,
  onSelectTool,
  onOpenModal,
}) => {
  const [language, setLanguage] = useState('English');

  return (
    <footer className="bg-[#F5F5FA] border-t border-[#E4E4EC] text-[#33333B] pt-14 pb-10">
      <div className="max-w-[1200px] mx-auto px-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-8 pb-12 border-b border-[#E4E4EC]">
          <div>
            <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#E5322D] mb-4">
              Product
            </h3>
            <ul className="space-y-2.5 text-[14px] text-[#4E4E58]">
              <li>
                <button type="button" onClick={onSelectHome} className="hover:text-[#E5322D] cursor-pointer">
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTool('merge-pdf')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  Features
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('premium')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  Pricing
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTool('create-workflow')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  Tools
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('faq')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  FAQ
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#E5322D] mb-4">
              Resources
            </h3>
            <ul className="space-y-2.5 text-[14px] text-[#4E4E58]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('desktop')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  iLovePDF Desktop
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('mobile')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  iLovePDF Mobile
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTool('sign-pdf')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  iLoveSign
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTool('pdf-to-markdown')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  iLoveAPI
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('iloveimg')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  iLoveIMG
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#E5322D] mb-4">
              Solutions
            </h3>
            <ul className="space-y-2.5 text-[14px] text-[#4E4E58]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('business')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  Business
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('premium')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  Education
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#E5322D] mb-4">
              Legal
            </h3>
            <ul className="space-y-2.5 text-[14px] text-[#4E4E58]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('security')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  Security
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('security')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  Privacy policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('faq')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  Terms &amp; conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('security')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  Cookies
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#E5322D] mb-4">
              Company
            </h3>
            <ul className="space-y-2.5 text-[14px] text-[#4E4E58]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('faq')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  About us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('business')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  Contact us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('premium')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  Blog
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('security')}
                  className="hover:text-[#E5322D] cursor-pointer"
                >
                  Press
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onOpenModal('mobile')}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-[#1E1E24] text-white rounded-lg text-xs font-semibold hover:bg-[#33333B] transition-colors cursor-pointer"
            >
              <span>Google Play</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('mobile')}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-[#1E1E24] text-white rounded-lg text-xs font-semibold hover:bg-[#33333B] transition-colors cursor-pointer"
            >
              <span>App Store</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('desktop')}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-white border border-[#DCDCE4] text-[#33333B] rounded-lg text-xs font-semibold hover:bg-[#EAEAEF] transition-colors cursor-pointer"
            >
              <span>Mac &amp; Windows</span>
            </button>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative inline-flex items-center">
            <Globe className="w-4 h-4 text-[#6E6E78] mr-2" aria-hidden="true" />
            <label htmlFor="footer-lang" className="sr-only">
              Select language
            </label>
            <select
              id="footer-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="appearance-none bg-transparent pr-6 py-1 text-sm font-medium text-[#33333B] cursor-pointer focus:outline-none"
            >
              <option value="English">English</option>
              <option value="Español">Español</option>
              <option value="Français">Français</option>
              <option value="Deutsch">Deutsch</option>
              <option value="Italiano">Italiano</option>
              <option value="Português">Português</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#6E6E78] -ml-5 pointer-events-none" aria-hidden="true" />
          </div>

          <div className="text-sm text-[#6E6E78]">
            © iLovePDF 2026 ® - Your PDF Editor
          </div>
        </div>
      </div>
    </footer>
  );
};
