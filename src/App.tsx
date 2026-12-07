import { ChatArea } from './components/Chat/ChatArea';
import { SettingsModal } from './components/Settings/SettingsModal';
import { Sidebar } from './components/Sidebar/Sidebar';
import { AppProvider } from './context/AppContext';

export function App() {
  return (
    <AppProvider>
      <div className="flex h-dvh w-full overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <Sidebar />
        <ChatArea />
        <SettingsModal />
      </div>
    </AppProvider>
  );
}

export default App;
