import React, {useState} from 'react';
import {Check, Shield, Lock, Award, ArrowRight} from 'lucide-react';
import {CATEGORY_TABS, PDF_TOOLS, ToolCategory} from '../data/tools';
import {ToolIcon} from './ToolIcon';
import {ModalType} from './Navbar';

interface HomeViewProps {
  onSelectTool: (toolId: string) => void;
  onOpenModal: (modal: ModalType) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({onSelectTool, onOpenModal}) => {
  const [activeCategory, setActiveCategory] = useState<ToolCategory>('All');

  const visibleTools =
    activeCategory === 'All'
      ? PDF_TOOLS
      : PDF_TOOLS.filter(
          (t) =>
            t.category === activeCategory ||
            t.secondaryCategories?.includes(activeCategory as Exclude<ToolCategory, 'All'>)
        );

  return (
    <main>
      {/* Hero + Tools Grid Section */}
      <section className="ilovepdf-hero-bg pt-10 pb-16 border-b border-[#EAEAEF]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6">
          <div className="max-w-[1060px] mx-auto text-center">
            <h1 className="text-[28px] sm:text-[34px] lg:text-[38px] font-bold tracking-[-0.02em] text-[#33333B] leading-[1.2]">
              Every tool you need to work with PDFs in one place
            </h1>
            <p className="mt-3.5 text-[16px] sm:text-[18px] text-[#565660] leading-[1.55] max-w-[780px] mx-auto">
              Every tool you need to use PDFs, at your fingertips. All are 100% FREE and easy to
              use! Merge, split, compress, convert, rotate, unlock and watermark PDFs with just a
              few clicks.
            </p>
          </div>

          {/* Interactive Category Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter PDF tools by category"
            className="mt-8 flex flex-wrap items-center justify-center gap-2"
          >
            {CATEGORY_TABS.map((cat) => {
              const isActive = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 text-[14px] font-medium rounded-full border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#33333B] text-white border-[#33333B]'
                      : 'bg-white text-[#33333B] border-[#DFDFE8] hover:border-[#33333B]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* 5-Column Tool Grid */}
          <div
            data-testid="tools-grid"
            className="mt-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4"
          >
            {visibleTools.map((tool) => {
              const isWorkflowCard = tool.id === 'create-workflow';
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onSelectTool(tool.id)}
                  className={`group relative flex flex-col items-start text-left p-6 rounded-xl border transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5322D] ${
                    isWorkflowCard
                      ? 'bg-[#33333B] border-[#33333B] text-white hover:bg-[#27272E] shadow-sm'
                      : 'bg-white border-[#EAEAEF] text-[#33333B] hover:border-[#D4D4DF] hover:shadow-[0_6px_20px_rgba(25,25,40,0.06)] hover:-translate-y-0.5'
                  }`}
                >
                  {tool.isNew && (
                    <span className="absolute top-3.5 right-4 text-[11px] font-bold text-[#E5322D]">
                      New!
                    </span>
                  )}

                  <div className="mb-4">
                    <ToolIcon
                      toolId={tool.id}
                      bg={tool.iconBg}
                      accent={tool.iconAccent}
                      size={38}
                    />
                  </div>

                  <h3
                    className={`text-[18px] font-bold leading-snug ${
                      isWorkflowCard ? 'text-white' : 'text-[#33333B]'
                    }`}
                  >
                    {tool.title}
                  </h3>
                  <p
                    className={`mt-2 text-[13px] leading-[1.5] ${
                      isWorkflowCard ? 'text-slate-300' : 'text-[#6E6E78]'
                    }`}
                  >
                    {tool.description}
                  </p>

                  {isWorkflowCard && (
                    <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-bold text-[#FF6B66] group-hover:underline">
                      Create workflow
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Work Your Way Section */}
      <section className="bg-white py-16 border-b border-[#EAEAEF]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <h2 className="text-[28px] sm:text-[32px] font-bold text-center text-[#33333B]">
            Work your way
          </h2>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            <button
              type="button"
              onClick={() => onOpenModal('desktop')}
              className="group flex flex-col text-left bg-[#F9F9FC] rounded-2xl border border-[#EAEAEF] overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
            >
              <div className="h-[200px] w-full overflow-hidden bg-[#EAEAEF]">
                <img
                  src="/src/assets/images/work_desktop_illustration_1796020505061.jpg"
                  alt="Work offline with Desktop"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="p-6">
                <h3 className="text-[18px] font-bold text-[#33333B]">Work offline with Desktop</h3>
                <p className="mt-2 text-[14px] text-[#6E6E78] leading-relaxed">
                  Batch edit and manage documents locally, with no internet and no limits.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('mobile')}
              className="group flex flex-col text-left bg-[#F9F9FC] rounded-2xl border border-[#EAEAEF] overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
            >
              <div className="h-[200px] w-full overflow-hidden bg-[#EAEAEF]">
                <img
                  src="/src/assets/images/work_mobile_illustration_1796020506668.jpg"
                  alt="On-the-go with Mobile"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="p-6">
                <h3 className="text-[18px] font-bold text-[#33333B]">On-the-go with Mobile</h3>
                <p className="mt-2 text-[14px] text-[#6E6E78] leading-relaxed">
                  Your favorite tools, right in your pocket. Keep working on your projects anytime,
                  anywhere.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('business')}
              className="group flex flex-col text-left bg-[#F9F9FC] rounded-2xl border border-[#EAEAEF] overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
            >
              <div className="h-[200px] w-full overflow-hidden bg-[#EAEAEF]">
                <img
                  src="/src/assets/images/work_business_illustration_1796020505583.jpg"
                  alt="Built for business"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="p-6">
                <h3 className="text-[18px] font-bold text-[#33333B]">Built for business</h3>
                <p className="mt-2 text-[14px] text-[#6E6E78] leading-relaxed">
                  Automate document management, onboard teams easily, and scale with flexible plans.
                </p>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Get More With Premium Section */}
      <section className="bg-[#FFF9ED] py-16 border-b border-[#F3E7CC]">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-[#EDDDB8] bg-white shadow-xs aspect-[4/3]">
              <img
                src="/src/assets/images/premium_workspace_graphic_1796020505969.jpg"
                alt="Become Premium workspace tools"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="md:col-span-7 md:pl-6">
            <h2 className="text-[28px] sm:text-[32px] font-bold text-[#33333B]">
              Get more with Premium
            </h2>
            <ul className="mt-5 space-y-3.5 text-[15px] text-[#4E4E58]">
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#74B83A] shrink-0 mt-0.5" aria-hidden="true" />
                <span>Get full access to iLovePDF and work offline with Desktop</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#74B83A] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Edit PDFs, get advanced OCR for scanned documents and request secure e-Signatures
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#74B83A] shrink-0 mt-0.5" aria-hidden="true" />
                <span>Connect tools and create custom workflows</span>
              </li>
            </ul>
            <div className="mt-7">
              <button
                type="button"
                onClick={() => onOpenModal('premium')}
                className="px-6 py-3 bg-[#F5B025] hover:bg-[#E09E1B] text-[#1E1E24] font-bold text-[15px] rounded-lg transition-colors cursor-pointer"
              >
                Get Premium
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* iLoveIMG Cross-Product Banner */}
      <section className="bg-white py-16 border-b border-[#EAEAEF]">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-5 order-2 md:order-1">
            <div className="rounded-2xl overflow-hidden border border-[#EAEAEF] bg-[#F5F5FA] aspect-[4/3]">
              <img
                src="/src/assets/images/iloveimg_showcase_graphic_1796020505961.jpg"
                alt="iLoveIMG photo and image editing suite"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div className="md:col-span-7 md:pl-6 order-1 md:order-2">
            <div className="text-[13px] font-bold text-[#3D78DC] uppercase tracking-wider">
              iLoveIMG
            </div>
            <h2 className="mt-2 text-[28px] sm:text-[32px] font-bold text-[#33333B]">
              Image editing made simple with iLoveIMG
            </h2>
            <p className="mt-3 text-[15px] text-[#6E6E78] leading-relaxed">
              Experience the speed, simplicity, and security you expect from iLovePDF tailored for
              image editing. Convert JPGs to PDF or extract high-resolution images from any PDF in
              seconds.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onSelectTool('jpg-to-pdf')}
                className="px-5 py-2.5 bg-[#3D78DC] hover:bg-[#2F66C5] text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer"
              >
                Try JPG to PDF
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('iloveimg')}
                className="px-5 py-2.5 bg-white border border-[#DCDCE4] hover:bg-[#F5F5FA] text-[#33333B] font-semibold text-sm rounded-lg transition-colors cursor-pointer"
              >
                Explore iLoveIMG
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Trusted By Millions Section */}
      <section className="bg-white py-16">
        <div className="max-w-[920px] mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-[28px] sm:text-[32px] font-bold text-[#33333B]">
            The PDF software trusted by millions of users
          </h2>
          <p className="mt-3 text-[15px] text-[#6E6E78] leading-relaxed max-w-[700px] mx-auto">
            iLovePDF is your number one web app for editing PDF with ease. Enjoy all the tools you
            need to work efficiently with your digital documents while keeping your data safe and
            secure.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-8 sm:gap-14">
            <div className="flex items-center gap-2.5 text-[#4E4E58]">
              <Shield className="w-7 h-7 text-[#33333B]" aria-hidden="true" />
              <div className="text-left">
                <div className="text-sm font-bold text-[#33333B]">ISO/IEC 27001</div>
                <div className="text-xs text-[#6E6E78]">Certified Security</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 text-[#4E4E58]">
              <Lock className="w-7 h-7 text-[#33333B]" aria-hidden="true" />
              <div className="text-left">
                <div className="text-sm font-bold text-[#33333B]">HTTPS Encryption</div>
                <div className="text-xs text-[#6E6E78]">Secure Connection</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 text-[#4E4E58]">
              <Award className="w-7 h-7 text-[#33333B]" aria-hidden="true" />
              <div className="text-left">
                <div className="text-sm font-bold text-[#33333B]">PDF Association</div>
                <div className="text-xs text-[#6E6E78]">Member Standard</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
