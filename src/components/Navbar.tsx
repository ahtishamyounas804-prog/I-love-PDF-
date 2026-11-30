import React, {useEffect, useRef, useState} from 'react';
import {
  ChevronDown,
  Grid,
  Menu,
  X,
  LogOut,
  Crown,
} from 'lucide-react';
import {PDF_TOOLS, PdfToolDef} from '../data/tools';
import {ToolIcon} from './ToolIcon';

export type ModalType =
  | null
  | 'login'
  | 'signup'
  | 'premium'
  | 'desktop'
  | 'mobile'
  | 'business'
  | 'iloveimg'
  | 'security'
  | 'faq';

interface NavbarProps {
  activeToolId: string | null;
  onSelectHome: () => void;
  onSelectTool: (toolId: string) => void;
  onOpenModal: (modal: ModalType) => void;
  userEmail: string | null;
  isPremium: boolean;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeToolId,
  onSelectHome,
  onSelectTool,
  onOpenModal,
  userEmail,
  isPremium,
  onLogout,
}) => {
  const [openMenu, setOpenMenu] = useState<'convert' | 'all' | 'apps' | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleToolPick = (toolId: string) => {
    setOpenMenu(null);
    setMobileOpen(false);
    onSelectTool(toolId);
  };

  const convertToPdfTools = PDF_TOOLS.filter((t) =>
    ['jpg-to-pdf', 'word-to-pdf', 'powerpoint-to-pdf', 'excel-to-pdf', 'html-to-pdf'].includes(
      t.id
    )
  );
  const convertFromPdfTools = PDF_TOOLS.filter((t) =>
    [
      'pdf-to-jpg',
      'pdf-to-word',
      'pdf-to-powerpoint',
      'pdf-to-excel',
      'pdf-to-pdfa',
      'pdf-to-markdown',
    ].includes(t.id)
  );

  const groupedAllTools: {heading: string; tools: PdfToolDef[]}[] = [
    {
      heading: 'Organize PDF',
      tools: PDF_TOOLS.filter((t) => t.category === 'Organize PDF'),
    },
    {
      heading: 'Optimize PDF',
      tools: PDF_TOOLS.filter((t) => t.category === 'Optimize PDF'),
    },
    {
      heading: 'Convert PDF',
      tools: PDF_TOOLS.filter((t) => t.category === 'Convert PDF'),
    },
    {
      heading: 'Edit PDF',
      tools: PDF_TOOLS.filter((t) => t.category === 'Edit PDF'),
    },
    {
      heading: 'Security & Intelligence',
      tools: PDF_TOOLS.filter(
        (t) =>
          t.category === 'PDF Security' ||
          t.category === 'PDF Intelligence' ||
          t.category === 'Workflows'
      ),
    },
  ];

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-40 h-[60px] bg-white border-b border-[#E6E6EC] shadow-[0_1px_4px_rgba(0,0,0,0.03)]"
    >
      <div className="h-full max-w-[1440px] mx-auto px-4 lg:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 lg:gap-8 min-w-0">
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              onSelectHome();
            }}
            aria-label="iLovePDF Home"
            className="flex items-center gap-1 text-[22px] font-extrabold tracking-tight text-[#1E1E24] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5322D] rounded"
          >
            <span>I</span>
            <svg
              width="24"
              height="22"
              viewBox="0 0 24 22"
              fill="none"
              aria-hidden="true"
              className="mx-0.5"
            >
              <path
                d="M12 20.5C12 20.5 2 13.8 2 6.8C2 3.6 4.5 1.2 7.5 1.2C9.4 1.2 11.1 2.2 12 3.8C12.9 2.2 14.6 1.2 16.5 1.2C19.5 1.2 22 3.6 22 6.8C22 13.8 12 20.5 12 20.5Z"
                fill="#E5322D"
              />
            </svg>
            <span>PDF</span>
          </button>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-5 xl:gap-6">
            <button
              type="button"
              onClick={() => handleToolPick('merge-pdf')}
              className={`text-[13px] font-bold tracking-[0.03em] uppercase whitespace-nowrap shrink-0 cursor-pointer transition-colors py-2 ${
                activeToolId === 'merge-pdf'
                  ? 'text-[#E5322D]'
                  : 'text-[#33333B] hover:text-[#E5322D]'
              }`}
            >
              Merge PDF
            </button>
            <button
              type="button"
              onClick={() => handleToolPick('split-pdf')}
              className={`text-[13px] font-bold tracking-[0.03em] uppercase whitespace-nowrap shrink-0 cursor-pointer transition-colors py-2 ${
                activeToolId === 'split-pdf'
                  ? 'text-[#E5322D]'
                  : 'text-[#33333B] hover:text-[#E5322D]'
              }`}
            >
              Split PDF
            </button>
            <button
              type="button"
              onClick={() => handleToolPick('compress-pdf')}
              className={`text-[13px] font-bold tracking-[0.03em] uppercase whitespace-nowrap shrink-0 cursor-pointer transition-colors py-2 ${
                activeToolId === 'compress-pdf'
                  ? 'text-[#E5322D]'
                  : 'text-[#33333B] hover:text-[#E5322D]'
              }`}
            >
              Compress PDF
            </button>

            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'convert'}
                onClick={() => setOpenMenu(openMenu === 'convert' ? null : 'convert')}
                className={`flex items-center gap-1 text-[13px] font-bold tracking-[0.03em] uppercase whitespace-nowrap shrink-0 cursor-pointer transition-colors py-2 ${
                  openMenu === 'convert'
                    ? 'text-[#E5322D]'
                    : 'text-[#33333B] hover:text-[#E5322D]'
                }`}
              >
                <span>Convert PDF</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              {openMenu === 'convert' && (
                <div className="absolute left-0 top-[46px] w-[520px] bg-white rounded-xl border border-[#E6E6EC] shadow-xl p-5 grid grid-cols-2 gap-6 z-50">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#6E6E78] mb-3">
                      Convert to PDF
                    </div>
                    <div className="space-y-1">
                      {convertToPdfTools.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => handleToolPick(t.id)}
                          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-[#F5F5FA] transition-colors cursor-pointer"
                        >
                          <ToolIcon toolId={t.id} bg={t.iconBg} accent={t.iconAccent} size={24} />
                          <span className="text-sm font-semibold text-[#33333B]">{t.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#6E6E78] mb-3">
                      Convert from PDF
                    </div>
                    <div className="space-y-1">
                      {convertFromPdfTools.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => handleToolPick(t.id)}
                          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-[#F5F5FA] transition-colors cursor-pointer"
                        >
                          <ToolIcon toolId={t.id} bg={t.iconBg} accent={t.iconAccent} size={24} />
                          <span className="text-sm font-semibold text-[#33333B]">{t.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'all'}
                onClick={() => setOpenMenu(openMenu === 'all' ? null : 'all')}
                className={`flex items-center gap-1 text-[13px] font-bold tracking-[0.03em] uppercase whitespace-nowrap shrink-0 cursor-pointer transition-colors py-2 ${
                  openMenu === 'all'
                    ? 'text-[#E5322D]'
                    : 'text-[#33333B] hover:text-[#E5322D]'
                }`}
              >
                <span>All PDF tools</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              {openMenu === 'all' && (
                <div className="fixed left-1/2 -translate-x-1/2 top-[62px] w-[min(1160px,calc(100vw-32px))] bg-white rounded-xl border border-[#E6E6EC] shadow-2xl p-6 grid grid-cols-5 gap-5 z-50 max-h-[80vh] overflow-y-auto">
                  {groupedAllTools.map((group) => (
                    <div key={group.heading}>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#6E6E78] mb-3">
                        {group.heading}
                      </div>
                      <div className="space-y-1">
                        {group.tools.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => handleToolPick(t.id)}
                            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left hover:bg-[#F5F5FA] transition-colors cursor-pointer"
                          >
                            <ToolIcon
                              toolId={t.id}
                              bg={t.iconBg}
                              accent={t.iconAccent}
                              size={22}
                            />
                            <span className="text-[13px] font-medium text-[#33333B] truncate">
                              {t.title}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </nav>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {userEmail ? (
            <div className="hidden sm:flex items-center gap-3">
              {isPremium ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                  <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                  Premium
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenModal('premium')}
                  className="text-xs font-semibold text-[#E5322D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Upgrade
                </button>
              )}
              <span className="text-sm font-medium text-[#33333B] max-w-[160px] truncate">
                {userEmail}
              </span>
              <button
                type="button"
                onClick={onLogout}
                aria-label="Log out"
                className="p-2 rounded-lg text-[#6E6E78] hover:text-[#33333B] hover:bg-[#F5F5FA] cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenModal('login')}
                className="px-3.5 py-2 text-[14px] font-semibold text-[#33333B] hover:text-[#E5322D] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('signup')}
                className="px-4 py-2 text-[14px] font-semibold text-white bg-[#E5322D] hover:bg-[#C92420] rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-xs"
              >
                Sign up
              </button>
            </div>
          )}

          <div className="relative">
            <button
              type="button"
              aria-label="More iLovePDF apps"
              aria-expanded={openMenu === 'apps'}
              onClick={() => setOpenMenu(openMenu === 'apps' ? null : 'apps')}
              className="p-2 rounded-lg text-[#33333B] hover:bg-[#F5F5FA] cursor-pointer transition-colors"
            >
              <Grid className="w-5 h-5" aria-hidden="true" />
            </button>

            {openMenu === 'apps' && (
              <div className="absolute right-0 top-[46px] w-[260px] bg-white rounded-xl border border-[#E6E6EC] shadow-xl p-3 z-50 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onSelectHome();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-[#F5F5FA] text-left cursor-pointer"
                >
                  <span className="text-sm font-bold text-[#33333B]">iLovePDF Web</span>
                  <span className="text-xs text-[#E5322D] font-semibold">Active</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenModal('iloveimg');
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-[#F5F5FA] text-left cursor-pointer"
                >
                  <span className="text-sm font-semibold text-[#33333B]">iLoveIMG</span>
                  <span className="text-xs text-[#6E6E78]">Image Tools</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenModal('desktop');
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-[#F5F5FA] text-left cursor-pointer"
                >
                  <span className="text-sm font-semibold text-[#33333B]">iLovePDF Desktop</span>
                  <span className="text-xs text-[#6E6E78]">Mac / Win</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenModal('mobile');
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-[#F5F5FA] text-left cursor-pointer"
                >
                  <span className="text-sm font-semibold text-[#33333B]">iLovePDF Mobile</span>
                  <span className="text-xs text-[#6E6E78]">iOS / Android</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenModal('premium');
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-amber-50 text-left cursor-pointer"
                >
                  <span className="text-sm font-semibold text-amber-800">Get Premium</span>
                  <span className="text-xs text-amber-700 font-semibold">Pro</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg text-[#33333B] hover:bg-[#F5F5FA] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-white border-b border-[#E6E6EC] shadow-lg px-4 py-4 space-y-3 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-2">
            {['merge-pdf', 'split-pdf', 'compress-pdf', 'pdf-to-word', 'jpg-to-pdf', 'edit-pdf'].map(
              (id) => {
                const tool = PDF_TOOLS.find((t) => t.id === id);
                if (!tool) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleToolPick(id)}
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-[#EAEAEF] text-left hover:bg-[#F5F5FA]"
                  >
                    <ToolIcon toolId={tool.id} bg={tool.iconBg} accent={tool.iconAccent} size={24} />
                    <span className="text-xs font-semibold text-[#33333B] truncate">
                      {tool.title}
                    </span>
                  </button>
                );
              }
            )}
          </div>
          {!userEmail && (
            <div className="flex items-center gap-2 pt-2 border-t border-[#EAEAEF]">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenModal('login');
                }}
                className="flex-1 py-2 text-sm font-semibold text-[#33333B] border border-[#DCDCE4] rounded-lg"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenModal('signup');
                }}
                className="flex-1 py-2 text-sm font-semibold text-white bg-[#E5322D] rounded-lg"
              >
                Sign up
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
