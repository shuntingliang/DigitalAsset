import { CheckCircle2, Info } from 'lucide-react';
import { AppProvider, useApp } from './store';
import { TopBar } from './components/TopBar';
import { LeftSidebar } from './components/LeftSidebar';
import { ObjectList } from './components/ObjectList';
import { DetailModal } from './components/DetailPanel';

function Toast() {
  const { state } = useApp();
  if (!state.toast) return null;
  const isInfo = state.toast.kind === 'info';
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[80] flex justify-center">
      <div
        key={state.toast.id}
        className="pop-in flex items-center gap-2 rounded-lg bg-[#0F172A] px-3.5 py-2.5 text-[12.5px] text-white shadow-[0_12px_32px_rgba(15,23,42,0.28)]"
      >
        {isInfo ? (
          <Info size={14} className="shrink-0 text-[#93C5FD]" />
        ) : (
          <CheckCircle2 size={14} className="shrink-0 text-[#4ADE80]" />
        )}
        <span className="max-w-[520px]">{state.toast.message}</span>
      </div>
    </div>
  );
}

function MainLayout() {
  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-canvas text-ink">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <LeftSidebar />
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <ObjectList />
        </main>
      </div>
      <DetailModal />
      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
