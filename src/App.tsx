import {useEffect, useState} from 'react';
import {PDF_TOOLS, getToolByIdOrSlug} from './data/tools';
import {Navbar, ModalType} from './components/Navbar';
import {HomeView} from './components/HomeView';
import {ToolWorkspace} from './components/ToolWorkspace';
import {Footer} from './components/Footer';
import {Modals} from './components/Modals';

function readInitialToolId(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const qTool = params.get('tool');
  if (qTool) {
    const match = getToolByIdOrSlug(qTool);
    if (match) return match.id;
  }
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  if (hash) {
    const match = getToolByIdOrSlug(hash);
    if (match) return match.id;
  }
  return null;
}

export default function App() {
  const [activeToolId, setActiveToolId] = useState<string | null>(() => readInitialToolId());
  const [preloadedFile, setPreloadedFile] = useState<File | null>(null);
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    const handleHashChange = () => {
      setActiveToolId(readInitialToolId());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleSelectHome = () => {
    setActiveToolId(null);
    setPreloadedFile(null);
    if (window.location.hash) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleSelectTool = (toolId: string, passFile?: File) => {
    const tool = getToolByIdOrSlug(toolId) || PDF_TOOLS[0];
    setPreloadedFile(passFile || null);
    setActiveToolId(tool.id);
    window.location.hash = tool.slug;
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const activeTool = activeToolId ? getToolByIdOrSlug(activeToolId) : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F5FA] text-[#33333B]">
      <Navbar
        activeToolId={activeTool?.id || null}
        onSelectHome={handleSelectHome}
        onSelectTool={(id) => handleSelectTool(id)}
        onOpenModal={setActiveModal}
        userEmail={userEmail}
        isPremium={isPremium}
        onLogout={() => {
          setUserEmail(null);
          setIsPremium(false);
        }}
      />

      <div className="flex-1">
        {activeTool ? (
          <ToolWorkspace
            tool={activeTool}
            preloadedPdf={preloadedFile}
            onBackHome={handleSelectHome}
            onSwitchTool={handleSelectTool}
          />
        ) : (
          <HomeView
            onSelectTool={(id) => handleSelectTool(id)}
            onOpenModal={setActiveModal}
          />
        )}
      </div>

      {!activeTool && (
        <Footer
          onSelectHome={handleSelectHome}
          onSelectTool={(id) => handleSelectTool(id)}
          onOpenModal={setActiveModal}
        />
      )}

      <Modals
        modal={activeModal}
        onClose={() => setActiveModal(null)}
        onAuthSuccess={(email) => setUserEmail(email)}
        onUpgradeSuccess={() => {
          setIsPremium(true);
          if (!userEmail) setUserEmail('member@ilovepdf.local');
        }}
        onSelectTool={(id) => handleSelectTool(id)}
      />
    </div>
  );
}
