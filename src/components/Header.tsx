import React from 'react';
import { BookOpen, Compass, HelpCircle, Menu, PackagePlus, Volume2, VolumeX, X } from 'lucide-react';
import { NavDestination } from '../types/game';

interface HeaderProps {
  activeNav: NavDestination;
  isPlayingGame: boolean;
  drawerOpen: boolean;
  soundEnabled: boolean;
  zenMode: boolean;
  onNavigate: (dest: NavDestination) => void;
  onToggleDrawer: (open: boolean) => void;
  onOpenLogbook: () => void;
  onOpenHowToPlay: () => void;
  onOpenPackStudio: () => void;
  onToggleSound: () => void;
  onToggleZenMode: () => void;
}

const NAV_ITEMS: { id: NavDestination; label: string }[] = [
  { id: 'daily', label: 'Daily Descent' },
  { id: 'endless', label: 'Endless' },
  { id: 'packs', label: 'Themed Packs' },
  { id: 'pressure_pop', label: 'Pressure Pop' },
  { id: 'archive', label: 'Archive' },
];

export const Header: React.FC<HeaderProps> = ({
  activeNav,
  isPlayingGame,
  drawerOpen,
  soundEnabled,
  zenMode,
  onNavigate,
  onToggleDrawer,
  onOpenLogbook,
  onOpenHowToPlay,
  onOpenPackStudio,
  onToggleSound,
  onToggleZenMode,
}) => {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#051420]/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-display text-xl font-bold tracking-wider text-white hover:text-cyan-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            ABYSSAL
          </button>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = !isPlayingGame && activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 cursor-pointer ${
                    isActive
                      ? 'text-cyan-200 border-cyan-400'
                      : 'text-slate-300 border-transparent hover:text-white hover:border-slate-600'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onToggleDrawer(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/80 px-4 py-2 text-xs font-semibold text-slate-100 hover:border-cyan-400/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Open menu drawer"
            >
              <Menu className="w-4 h-4 text-cyan-300" />
              <span>Menu</span>
            </button>
          </div>
        </div>
      </header>

      {/* Slide-over Navigation & Utility Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={() => onToggleDrawer(false)}
          />
          <aside className="relative z-10 w-full max-w-xs bg-[#061826] border-l border-slate-800 h-full p-6 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="font-display text-lg font-bold text-white tracking-wide">
                  Bridge Menu
                </span>
                <button
                  type="button"
                  onClick={() => onToggleDrawer(false)}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mobile Mode Links */}
              <div className="md:hidden space-y-1 border-b border-slate-800 pb-4">
                <div className="text-xs font-medium text-slate-400 mb-2">Expeditions</div>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('home');
                    onToggleDrawer(false);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800/70 cursor-pointer"
                >
                  Harbor Home
                </button>
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      onToggleDrawer(false);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800/70 cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Drawer Utilities */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-400 mb-2">Ship Stations</div>
                <button
                  type="button"
                  onClick={() => {
                    onToggleDrawer(false);
                    onOpenLogbook();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800/80 transition-colors cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-cyan-300" />
                  <span>Logbook & Buddies</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onToggleDrawer(false);
                    onOpenPackStudio();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800/80 transition-colors cursor-pointer"
                >
                  <PackagePlus className="w-4 h-4 text-teal-300" />
                  <span>Pack Studio</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onToggleDrawer(false);
                    onOpenHowToPlay();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800/80 transition-colors cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4 text-amber-300" />
                  <span>How to Play</span>
                </button>
              </div>

              {/* Settings Toggles */}
              <div className="space-y-3 pt-4 border-t border-slate-800">
                <div className="text-xs font-medium text-slate-400">Dive Settings</div>

                <button
                  type="button"
                  onClick={onToggleSound}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg border border-slate-800 bg-slate-900/60 text-sm text-slate-200 hover:border-cyan-500/40 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    {soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-cyan-300" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-slate-500" />
                    )}
                    <span>Sonar Audio</span>
                  </span>
                  <span className="text-xs font-mono text-cyan-300">
                    {soundEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleZenMode}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg border border-slate-800 bg-slate-900/60 text-sm text-slate-200 hover:border-cyan-500/40 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Compass className="w-4 h-4 text-teal-300" />
                    <span>Untimed Zen Mode</span>
                  </span>
                  <span className="text-xs font-mono text-teal-300">
                    {zenMode ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>
            </div>

            <div className="pt-6 text-xs text-slate-500">
              100% local & offline · All dive records stored on this device.
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
