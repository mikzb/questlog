import { useCallback, useEffect, useState } from 'react';
import type { ActiveView, AppSettings, GameEntry, GameStatus } from './types/game';
import {
  addGame,
  bulkUpsertGames,
  clearAllGames,
  deleteGame,
  getAllGames,
  loadSettings,
  saveSettings,
  updateGame,
} from './db/storage';
import { createSampleGames } from './db/sampleData';
import { getTodayIso } from './utils/timelineLayout';
import { Header } from './components/Header';
import { LibraryView } from './components/LibraryView';
import { TimelineView } from './components/TimelineView';
import { AddGameModal } from './components/AddGameModal';
import { GameDetailDrawer } from './components/GameDetailDrawer';
import { SettingsModal } from './components/SettingsModal';

export default function App() {
  const [games, setGames] = useState<GameEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<ActiveView>('library');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [selectedGame, setSelectedGame] = useState<GameEntry | null>(null);

  const refreshGames = useCallback(async () => {
    const all = await getAllGames();
    setGames(all);
  }, []);

  useEffect(() => {
    void refreshGames().finally(() => setLoading(false));
  }, [refreshGames]);

  const handleAddGame = async (input: Omit<GameEntry, 'id' | 'createdAt' | 'updatedAt'>) => {
    await addGame(input);
    await refreshGames();
  };

  const handleChangeStatus = async (game: GameEntry, status: GameStatus) => {
    const changes: Partial<Omit<GameEntry, 'id' | 'createdAt'>> = { status };
    if (status === 'completed' && !game.completionDate) {
      changes.completionDate = getTodayIso();
    }
    await updateGame(game.id, changes);
    await refreshGames();
  };

  const handleSaveDetails = async (
    id: string,
    changes: Partial<Omit<GameEntry, 'id' | 'createdAt'>>
  ) => {
    const updated = await updateGame(id, changes);
    await refreshGames();
    if (updated && selectedGame?.id === id) {
      setSelectedGame(updated);
    }
  };

  const handleDeleteGame = async (id: string) => {
    await deleteGame(id);
    await refreshGames();
  };

  const handleQuickCompleteToday = async (game: GameEntry) => {
    await updateGame(game.id, {
      status: 'completed',
      completionDate: getTodayIso(),
    });
    await refreshGames();
  };

  const handleLoadSamples = async () => {
    await bulkUpsertGames(createSampleGames());
    await refreshGames();
  };

  const handleImportGames = async (imported: GameEntry[]) => {
    await bulkUpsertGames(imported);
    await refreshGames();
  };

  const handleClearLibrary = async () => {
    await clearAllGames();
    await refreshGames();
  };

  const handleSaveSettings = (next: AppSettings) => {
    saveSettings(next);
    setSettings(next);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Subtle ambient top glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-80 bg-gradient-to-b from-indigo-950/35 via-slate-950/10 to-transparent" />

      <Header
        activeView={activeView}
        onChangeView={setActiveView}
        games={games}
        provider={settings.provider}
        onOpenAdd={() => setIsAddOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <main className="pb-16">
        {loading ? (
          <div className="flex items-center justify-center py-32 text-sm text-slate-400">
            Loading local library...
          </div>
        ) : activeView === 'library' ? (
          <LibraryView
            games={games}
            onSelectGame={setSelectedGame}
            onChangeStatus={handleChangeStatus}
            onOpenAdd={() => setIsAddOpen(true)}
            onLoadSamples={handleLoadSamples}
          />
        ) : (
          <TimelineView
            games={games}
            onSelectGame={setSelectedGame}
            onQuickCompleteToday={handleQuickCompleteToday}
            onOpenAdd={() => setIsAddOpen(true)}
            onLoadSamples={handleLoadSamples}
          />
        )}
      </main>

      <AddGameModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        settings={settings}
        existingGames={games}
        onAddGame={handleAddGame}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <GameDetailDrawer
        game={selectedGame}
        onClose={() => setSelectedGame(null)}
        onSave={handleSaveDetails}
        onDelete={handleDeleteGame}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        games={games}
        onSaveSettings={handleSaveSettings}
        onImportGames={handleImportGames}
        onLoadSamples={handleLoadSamples}
        onClearLibrary={handleClearLibrary}
      />
    </div>
  );
}
