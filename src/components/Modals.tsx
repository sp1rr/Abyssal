import React, { useState } from 'react';
import { Check, Copy, Download, Lock, Trash2, Upload, X } from 'lucide-react';
import { COMPANIONS, RANK_BADGES, TIER_META } from '../data/catalog';
import { CompanionId, PackDefinition, PromptItem, RarityTier, UserProgress } from '../types/game';
import { isCompanionUnlocked } from '../utils/storage';
import { CompanionArtwork } from './CompanionArtwork';

/* -------------------------------------------------------------------------- */
/*                               LOGBOOK MODAL                                */
/* -------------------------------------------------------------------------- */

interface LogbookModalProps {
  progress: UserProgress;
  onEquipCompanion: (id: CompanionId) => void;
  onClose: () => void;
}

const STAT_TIERS: RarityTier[] = [
  'abyssal_gem',
  'midnight',
  'twilight',
  'current',
  'mirage',
  'driftwood',
  'miss',
];

export const LogbookModal: React.FC<LogbookModalProps> = ({
  progress,
  onEquipCompanion,
  onClose,
}) => {
  const avgDepth =
    progress.totalRunsCompleted > 0
      ? Math.round(progress.totalMetersDescended / progress.totalRunsCompleted)
      : 0;
  const maxTierCount = Math.max(1, ...Object.values(progress.tierCounts));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/70 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-xl border border-cyan-500/25 bg-[#061826] p-6 sm:p-8 space-y-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-cyan-300">Personal Career Record</div>
            <h2 className="font-display text-2xl font-bold text-white">Logbook & Buddies</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close logbook"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Career Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
            <div className="text-xs text-slate-400">Daily Streak</div>
            <div className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
              {progress.currentDailyStreak}d
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Best: {progress.bestDailyStreak}d
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
            <div className="text-xs text-slate-400">Best Dive Depth</div>
            <div className="font-mono text-2xl font-bold text-cyan-200 tabular-nums mt-1">
              {(progress.bestRunScore * 10).toLocaleString()} m
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {progress.bestRunScore} / 700 pts
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
            <div className="text-xs text-slate-400">Average Depth</div>
            <div className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
              {avgDepth.toLocaleString()} m
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {progress.totalRunsCompleted} dives logged
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
            <div className="text-xs text-slate-400">Cumulative Depth</div>
            <div className="font-mono text-2xl font-bold text-emerald-300 tabular-nums mt-1">
              {progress.totalMetersDescended.toLocaleString()} m
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Lifetime total</div>
          </div>
        </div>

        {/* Tier Distribution */}
        <div className="space-y-3">
          <h3 className="font-display text-lg font-semibold text-white">Specimen Tier Breakdown</h3>
          <div className="space-y-2">
            {STAT_TIERS.map((tier) => {
              const count = progress.tierCounts[tier] ?? 0;
              const widthPct = Math.round((count / maxTierCount) * 100);
              const meta = TIER_META[tier];

              return (
                <div key={tier} className="grid grid-cols-12 items-center gap-3 text-xs">
                  <div className={`col-span-4 sm:col-span-3 font-medium truncate ${meta.colorText}`}>
                    {meta.label}
                  </div>
                  <div className="col-span-6 sm:col-span-7 h-2 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-cyan-400/75 transition-all duration-300"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                  <div className="col-span-2 text-right font-mono text-slate-300 tabular-nums">
                    {count}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Collectible Companions / Submersibles */}
        <div className="space-y-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">
              Submersibles & Deep-Sea Companions
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Unlock vessels via cumulative depth or daily streaks. Equipped companion sails in your Depth Gauge.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {COMPANIONS.map((comp) => {
              const unlocked = isCompanionUnlocked(comp, progress);
              const equipped = progress.settings.equippedCompanion === comp.id;

              return (
                <div
                  key={comp.id}
                  className={`rounded-xl border p-4 flex items-center gap-4 ${
                    equipped
                      ? 'border-cyan-400/60 bg-cyan-950/30'
                      : unlocked
                        ? 'border-slate-800 bg-slate-900/65'
                        : 'border-slate-800/60 bg-slate-950/50'
                  }`}
                >
                  <CompanionArtwork id={comp.id} size={52} locked={!unlocked} />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-white truncate">{comp.name}</span>
                      {!unlocked && <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
                    </div>
                    <div className="text-[11px] text-cyan-300/80">{comp.role}</div>
                    <p className="text-xs text-slate-400 mt-1 leading-snug">
                      {unlocked ? comp.description : comp.unlockRequirementLabel}
                    </p>
                  </div>

                  {unlocked && (
                    <button
                      type="button"
                      onClick={() => onEquipCompanion(comp.id)}
                      disabled={equipped}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold shrink-0 cursor-pointer ${
                        equipped
                          ? 'bg-cyan-500/20 text-cyan-200 cursor-default'
                          : 'bg-slate-800 text-slate-200 hover:bg-cyan-400 hover:text-slate-950 transition-colors'
                      }`}
                    >
                      {equipped ? 'Equipped' : 'Equip'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                              HOW TO PLAY MODAL                             */
/* -------------------------------------------------------------------------- */

export const HowToPlayModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const tiers: RarityTier[] = [
    'abyssal_gem',
    'midnight',
    'twilight',
    'current',
    'mirage',
    'driftwood',
    'miss',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/70 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-xl border border-cyan-500/25 bg-[#061826] p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-cyan-300">Diver Briefing</div>
            <h2 className="font-display text-2xl font-bold text-white">How to Play ABYSSAL</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
          <p>
            <strong className="text-white">Reverse Trivia:</strong> Every standard dive has{' '}
            <strong className="text-cyan-200">7 open-ended prompts</strong>. Instead of picking the
            most obvious answer, search for valid answers that almost nobody else thinks to name.
            Every point equals <strong className="text-cyan-200">10 meters of depth</strong> (max 700 pts = 7,000 m).
          </p>
          <p>
            <strong className="text-white">Read Window & Free Retries:</strong> Each prompt opens
            with a <strong className="text-amber-300">3-second read window</strong> before the input
            unlocks, followed by a <strong className="text-cyan-200">25-second shot clock</strong>.
            Wrong guesses shake and clear cleanly without penalty—keep trying until time runs out!
          </p>
        </div>

        <div className="space-y-2.5">
          <h3 className="font-display text-base font-semibold text-white">Depth Tiers</h3>
          <div className="space-y-2">
            {tiers.map((t) => {
              const meta = TIER_META[t];
              return (
                <div
                  key={t}
                  className="flex items-start justify-between gap-4 rounded-lg border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className={`font-semibold ${meta.colorText}`}>{meta.label}</span>
                    <div className="text-slate-400 mt-0.5">{meta.description}</div>
                  </div>
                  <div className="font-mono text-slate-200 tabular-nums shrink-0 text-right">
                    <div>{meta.points} pts</div>
                    <div className="text-cyan-300">{meta.meters} m</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-display text-base font-semibold text-white">Rank Badges (7 Rounds)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {RANK_BADGES.map((badge) => (
              <div
                key={badge.title}
                className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/40 px-3 py-2"
              >
                <span className="font-semibold text-slate-100">{badge.title}</span>
                <span className="font-mono text-slate-400 tabular-nums">
                  {badge.minPoints}–{badge.maxPoints} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                              PACK STUDIO MODAL                             */
/* -------------------------------------------------------------------------- */

const SAMPLE_PACK_JSON = {
  title: 'Ocean Wonders & Voyages',
  subtitle: 'Custom deck of maritime islands, ships, and deep trenches.',
  prompts: [
    {
      id: 'custom-oceans-seas',
      category: 'Geography',
      prompt: 'Name any major sea or ocean on Earth.',
      constraintNote: 'Recognized oceans and marginal seas.',
      answers: [
        { canonical: 'Pacific Ocean', aliases: ['pacific'], tier: 'driftwood', pickRate: 55.0 },
        { canonical: 'Atlantic Ocean', aliases: ['atlantic'], tier: 'driftwood', pickRate: 48.0 },
        { canonical: 'Red Sea', tier: 'mirage', pickRate: 24.0, quip: 'Everyone jumps on the colorful seas first!' },
        { canonical: 'Coral Sea', tier: 'current', pickRate: 16.0 },
        { canonical: 'Bering Sea', tier: 'twilight', pickRate: 7.5 },
        { canonical: 'Sargasso Sea', tier: 'midnight', pickRate: 2.8 },
        { canonical: 'Amundsen Sea', tier: 'abyssal_gem', pickRate: 0.4, quip: 'Icy Antarctic current far off every radar.' },
      ],
    },
  ],
};

interface PackStudioModalProps {
  customPacks: PackDefinition[];
  onImportPack: (pack: PackDefinition) => void;
  onDeleteCustomPack: (packId: string) => void;
  onClose: () => void;
}

export const PackStudioModal: React.FC<PackStudioModalProps> = ({
  customPacks,
  onImportPack,
  onDeleteCustomPack,
  onClose,
}) => {
  const [jsonText, setJsonText] = useState<string>(JSON.stringify(SAMPLE_PACK_JSON, null, 2));
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusSuccess, setStatusSuccess] = useState<string | null>(null);
  const [copiedSample, setCopiedSample] = useState<boolean>(false);

  const handleImport = () => {
    setStatusError(null);
    setStatusSuccess(null);

    try {
      const parsed = JSON.parse(jsonText) as {
        title?: string;
        subtitle?: string;
        prompts?: PromptItem[];
      };

      if (!parsed.title || typeof parsed.title !== 'string') {
        setStatusError('Pack JSON must include a string "title".');
        return;
      }
      if (!Array.isArray(parsed.prompts) || parsed.prompts.length === 0) {
        setStatusError('Pack JSON must include a non-empty "prompts" array.');
        return;
      }

      for (let i = 0; i < parsed.prompts.length; i++) {
        const p = parsed.prompts[i];
        if (!p.prompt || !Array.isArray(p.answers) || p.answers.length === 0) {
          setStatusError(`Prompt #${i + 1} needs a "prompt" string and at least one answer.`);
          return;
        }
      }

      const normalizedPrompts: PromptItem[] = parsed.prompts.map((p, idx) => ({
        id: p.id || `custom-${Date.now()}-${idx}`,
        category: p.category || 'Geography',
        prompt: p.prompt,
        constraintNote: p.constraintNote,
        answers: p.answers,
      }));

      const newPack: PackDefinition = {
        id: `custom-pack-${Date.now()}`,
        title: parsed.title.trim(),
        subtitle: (parsed.subtitle ?? 'Imported custom expedition pack.').trim(),
        isCustom: true,
        prompts: normalizedPrompts,
      };

      onImportPack(newPack);
      setStatusSuccess(`Imported "${newPack.title}" (${normalizedPrompts.length} prompt${normalizedPrompts.length === 1 ? '' : 's'})!`);
    } catch {
      setStatusError('Invalid JSON syntax. Check brackets, quotes, and trailing commas.');
    }
  };

  const handleDownloadPack = (pack: PackDefinition) => {
    const payload = JSON.stringify(
      {
        title: pack.title,
        subtitle: pack.subtitle,
        prompts: pack.prompts ?? [],
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pack.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(SAMPLE_PACK_JSON, null, 2));
      setCopiedSample(true);
      window.setTimeout(() => setCopiedSample(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/70 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-xl border border-cyan-500/25 bg-[#061826] p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-teal-300">JSON Import & Export</div>
            <h2 className="font-display text-2xl font-bold text-white">Pack Studio</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close Pack Studio"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed">
          Paste a custom pack JSON below to add it to your local Themed Packs library, or export your custom decks.
        </p>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-slate-400">Custom Pack JSON</label>
            <button
              type="button"
              onClick={handleCopyTemplate}
              className="inline-flex items-center gap-1.5 text-xs text-cyan-300 hover:text-cyan-200 cursor-pointer"
            >
              {copiedSample ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSample ? 'Template Copied' : 'Copy Template'}</span>
            </button>
          </div>
          <textarea
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            rows={10}
            spellCheck={false}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3.5 font-mono text-xs text-cyan-100 focus:outline-none focus:border-cyan-400"
          />
          {statusError && <div className="text-xs text-rose-300">{statusError}</div>}
          {statusSuccess && <div className="text-xs text-emerald-300">{statusSuccess}</div>}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleImport}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-300 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import Pack Locally</span>
            </button>
          </div>
        </div>

        {/* Saved Custom Packs */}
        <div className="space-y-3 pt-4 border-t border-slate-800">
          <h3 className="font-display text-base font-semibold text-white">
            Saved Custom Packs ({customPacks.length})
          </h3>
          {customPacks.length === 0 ? (
            <div className="text-xs text-slate-500">No custom packs imported yet.</div>
          ) : (
            <div className="space-y-2">
              {customPacks.map((pack) => (
                <div
                  key={pack.id}
                  className="flex items-center justify-between gap-4 rounded-lg border border-slate-800 bg-slate-900/60 px-4 py-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-white">{pack.title}</div>
                    <div className="text-xs text-slate-400">
                      {pack.prompts?.length ?? 0} prompts
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadPack(pack)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-400/50 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCustomPack(pack.id)}
                      className="p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-rose-300 hover:border-rose-500/40 cursor-pointer"
                      aria-label={`Delete ${pack.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
