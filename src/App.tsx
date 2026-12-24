import { CheckCircle2, Info } from 'lucide-react';
import { AppProvider, useApp } from './store';
import { TopBar } from './components/TopBar';
import { LeftSidebar } from './components/LeftSidebar';
import { ObjectList } from './components/ObjectList';
import { DetailPanel } from './components/DetailPanel';

function Toast() {
  const { state } = useApp();
  if (!state.toast) return null;
  return (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 fade-in">
      <div className="flex items-center gap-2 rounded-lg bg-[#172033] px-3.5 py-2.5 text-[12.5px] text-white shadow-pop">
        {state.toast.kind === 'success' ? (
          <CheckCircle2 size={14} className="text-[#4ADE80]" />
        ) : (
          <Info size={14} className="text-[#93C5FD]" />
        )}
        {state.toast.message}
      </div>
    </div>
  );
}

function MainLayout() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-canvas">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <LeftSidebar />
        <main className="flex min-w-0 flex-1 flex-col">
          <ObjectList />
        </main>
        <DetailPanel />
      </div>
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
