import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { AppProvider, useApp } from './store';
import { Sidebar, TopBar, LifecycleDrawer } from './components/layout';
import { StructurePage, BehaviorPage, RulePage, CollabPage, VersionCenterPage } from './components/list';
import { DetailModal, TargetModals } from './components/details';
import { NewItemModal, GlobalSearchModal } from './components/modals';

function Toast() {
  const { state, dispatch } = useApp();
  if (!state.toast) return null;
  const tone = state.toast.kind;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[90] flex justify-center">
      <div
        className={
          'pointer-events-auto flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[12.5px] shadow-modal anim-pop ' +
          (tone === 'warning'
            ? 'border-[#FDE3BF] bg-[#FFF9F0] text-[#92400E]'
            : tone === 'info'
              ? 'border-[#DBE8FF] bg-[#F5F9FF] text-[#1E40AF]'
              : 'border-[#CDEFD8] bg-[#F3FDF6] text-[#15803D]')
        }
      >
        {tone === 'warning' ? <AlertTriangle size={14} /> : tone === 'info' ? <Info size={14} /> : <CheckCircle2 size={14} />}
        {state.toast.message}
        <button className="ml-2 text-[11px] opacity-60 hover:opacity-100" onClick={() => dispatch({ type: 'dismiss-toast' })}>
          关闭
        </button>
      </div>
    </div>
  );
}

function Shell() {
  const { state } = useApp();
  const [searchOpen, setSearchOpen] = useState(false);
  const [lifeOpen, setLifeOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="flex h-full min-h-screen bg-canvas">
      <Sidebar onOpenLifecycle={() => setLifeOpen(true)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onSearch={() => setSearchOpen(true)} />
        <main className="min-h-0 flex-1 overflow-auto px-6 py-5">
          <div className="mx-auto max-w-[1440px]">
            {state.tab === 'structure' && <StructurePage />}
            {state.tab === 'behavior' && <BehaviorPage />}
            {state.tab === 'rule' && <RulePage />}
            {state.tab === 'collab' && <CollabPage />}
            {state.tab === 'version' && <VersionCenterPage />}
            <footer className="mt-6 flex items-center justify-between border-t border-line pt-3 text-[10.5px] text-faint">
              <span>SD-01 领域设计工作台 · {state.business.name} {state.business.version}</span>
              <span>结构 / 行为 / 规则 / 协作 / 版本 五域联动</span>
            </footer>
          </div>
        </main>
      </div>

      <DetailModal />
      <NewItemModal />
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <TargetModals />
      <LifecycleDrawer open={lifeOpen} onClose={() => setLifeOpen(false)} />
      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
