import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, RotateCcw, Search, Sparkles } from 'lucide-react';
import { getOceanZoneForMeters, getRankForScore, TIER_META } from '../data/catalog';
import { ActiveRunState, CompanionDef, PromptAnswer, PromptItem, RarityTier } from '../types/game';
import { getDailyNumber, getSimulatedDistribution } from '../utils/seeding';
import { CompanionArtwork } from './CompanionArtwork';

interface SonarLogProps {
  run: ActiveRunState;
  promptMap: Map<string, PromptItem>;
  newlyUnlockedCompanions?: CompanionDef[];
  onPlayAgain?: () => void;
  onBackHome: () => void;
}

const ORDERED_ARCHIVE_TIERS: Exclude<RarityTier, 'miss'>[] = [
  'abyssal_gem',
  'midnight',
  'twilight',
  'current',
  'mirage',
  'driftwood',
];

function getTimeUntilLocalMidnight(): string {
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
  const diffMs = Math.max(0, midnight.getTime() - now.getTime());
  const hrs = Math.floor(diffMs / (1000 * 60 * 60));
  const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const secs = Math.floor((diffMs % (1000 * 60)) / 1000);
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export const SonarLog: React.FC<SonarLogProps> = ({
  run,
  promptMap,
  newlyUnlockedCompanions = [],
  onPlayAgain,
  onBackHome,
}) => {
  const [copied, setCopied] = useState(false);
  const [expandedPromptId, setExpandedPromptId] = useState<string | null>(null);
  const [archiveSearch, setArchiveSearch] = useState<string>('');
  const [midnightCountdown, setMidnightCountdown] = useState<string>(getTimeUntilLocalMidnight());

  useEffect(() => {
    if (run.mode !== 'daily') return;
    const timer = window.setInterval(() => {
      setMidnightCountdown(getTimeUntilLocalMidnight());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [run.mode]);

  const maxPossibleScore = Math.max(100, run.results.length * 100);
  // Scale to 700-pt badge chart if a custom pack has != 7 prompts
  const normalizedScoreForRank =
    run.results.length > 0 ? Math.round((run.totalPoints / maxPossibleScore) * 700) : 0;
  const rank = getRankForScore(normalizedScoreForRank);
  const oceanZone = getOceanZoneForMeters(run.totalMeters);

  const distribution = useMemo(
    () => getSimulatedDistribution(run.seed, run.totalPoints, maxPossibleScore),
    [run.seed, run.totalPoints, maxPossibleScore]
  );

  const runLabel = useMemo(() => {
    if (run.mode === 'daily' && run.dateKey) {
      return `Daily Dive #${getDailyNumber(run.dateKey)}`;
    }
    if (run.mode === 'archive' && run.dateKey) {
      return `Archive Dive · ${run.dateKey}`;
    }
    if (run.mode === 'endless' && run.endlessNumber !== undefined) {
      return `Endless Dive #${run.endlessNumber}`;
    }
    return run.packTitle ?? 'Themed Expedition';
  }, [run]);

  const handleCopyShareCard = async () => {
    const blocks = run.results.map((r) => TIER_META[r.tier].blockEmoji).join('');
    const summary = [
      `ABYSSAL — ${runLabel}`,
      `Depth: ${run.totalMeters.toLocaleString()} m (${run.totalPoints}/${maxPossibleScore} pts)`,
      `Rank: ${rank.title} · Outscored ${distribution.percentile}% of divers`,
      blocks,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = summary;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  // Build SVG bell-curve path
  const svgW = 540;
  const svgH = 140;
  const padX = 16;
  const padTop = 16;
  const padBottom = 22;
  const innerW = svgW - padX * 2;
  const innerH = svgH - padTop - padBottom;

  const curvePath = useMemo(() => {
    const coords = distribution.points.map((pt) => {
      const x = padX + (pt.score / maxPossibleScore) * innerW;
      const y = padTop + (1 - pt.density) * innerH;
      return { x, y };
    });

    if (coords.length === 0) return { line: '', area: '' };

    const line = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const last = coords[coords.length - 1];
    const first = coords[0];
    const area = `${line} L ${last.x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${first.x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`;

    return { line, area };
  }, [distribution.points, maxPossibleScore]);

  const playerMarkerX =
    padX + (Math.min(maxPossibleScore, Math.max(0, run.totalPoints)) / maxPossibleScore) * innerW;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-8">
      {/* Top Sonar Summary Card */}
      <section className="rounded-xl border border-cyan-500/25 bg-slate-900/75 p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-cyan-300 mb-2">
              <span>Sonar Log</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-300">{runLabel}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-300">{oceanZone.name}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              {run.totalMeters.toLocaleString()} m Descended
            </h1>
            <p className="text-slate-300 mt-1.5 text-sm sm:text-base">
              Rank Achieved: <span className="font-semibold text-cyan-200">{rank.title}</span> — {rank.subtitle}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleCopyShareCard}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Dive Card Copied' : 'Share Dive Card'}</span>
            </button>

            {onPlayAgain && (
              <button
                type="button"
                onClick={onPlayAgain}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-5 py-3 text-sm font-semibold text-slate-100 hover:border-cyan-400/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Dive Again</span>
              </button>
            )}

            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center justify-center rounded-lg border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Harbor
            </button>
          </div>
        </div>

        {/* Tier Emoji Strip & Daily Countdown */}
        <div className="mt-6 pt-5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 mr-1">Dive Profile:</span>
            <div className="flex items-center gap-1.5 text-lg" aria-label="Round depth tiers">
              {run.results.map((r) => (
                <span key={r.roundIndex} title={`Prompt ${r.roundIndex + 1}: ${TIER_META[r.tier].label}`}>
                  {TIER_META[r.tier].blockEmoji}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-400 font-mono tabular-nums">
            <span>
              Score: <strong className="text-white">{run.totalPoints}</strong> / {maxPossibleScore} pts
            </span>
            {run.mode === 'daily' && (
              <>
                <span className="text-slate-700" aria-hidden="true">|</span>
                <span>Next Daily Dive in {midnightCountdown}</span>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Newly Unlocked Companion Notification */}
      {newlyUnlockedCompanions.length > 0 && (
        <section className="rounded-xl border border-emerald-400/40 bg-emerald-950/35 p-5 flex flex-wrap items-center gap-4">
          {newlyUnlockedCompanions.map((comp) => (
            <div key={comp.id} className="flex items-center gap-4">
              <CompanionArtwork id={comp.id} size={52} />
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>New Companion Unlocked</span>
                </div>
                <div className="font-display text-lg font-bold text-white">{comp.name}</div>
                <div className="text-xs text-slate-300">{comp.description}</div>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Simulated Global Score Distribution Curve */}
      <section className="rounded-xl border border-slate-800/90 bg-slate-900/60 p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Fleet Depth Distribution
            </h2>
            <p className="text-sm text-slate-400 mt-0.5">
              Simulated diver bell curve for this exact 7-prompt seed (fleet average {distribution.mean} pts).
            </p>
          </div>
          <div className="text-base sm:text-lg font-semibold text-cyan-200 font-mono tabular-nums">
            Outscored {distribution.percentile}% of divers
          </div>
        </div>

        <div className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-36 sm:h-44"
            role="img"
            aria-label={`Simulated score distribution curve showing your score of ${run.totalPoints} points outscoring ${distribution.percentile}% of divers`}
          >
            <defs>
              <linearGradient id="abyssalCurveFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Baseline */}
            <line
              x1={padX}
              y1={padTop + innerH}
              x2={padX + innerW}
              y2={padTop + innerH}
              stroke="#1e293b"
              strokeWidth="1.5"
            />

            {/* Bell Curve Fill & Stroke */}
            <path d={curvePath.area} fill="url(#abyssalCurveFill)" />
            <path d={curvePath.line} fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />

            {/* Player Marker */}
            <line
              x1={playerMarkerX}
              y1={8}
              x2={playerMarkerX}
              y2={padTop + innerH}
              stroke="#34d399"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <circle cx={playerMarkerX} cy={12} r="4.5" fill="#34d399" />

            {/* Axis Labels */}
            <text x={padX} y={svgH - 4} fill="#64748b" fontSize="11" fontFamily="monospace">
              0m
            </text>
            <text
              x={padX + innerW / 2}
              y={svgH - 4}
              fill="#64748b"
              fontSize="11"
              fontFamily="monospace"
              textAnchor="middle"
            >
              {Math.round((maxPossibleScore * 10) / 2).toLocaleString()}m
            </text>
            <text
              x={padX + innerW}
              y={svgH - 4}
              fill="#64748b"
              fontSize="11"
              fontFamily="monospace"
              textAnchor="end"
            >
              {(maxPossibleScore * 10).toLocaleString()}m
            </text>
          </svg>
        </div>
      </section>

      {/* Round-by-Round Breakdown + Specimen Archive */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-white">
            Round Breakdown & Specimen Archive
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Expand any prompt to inspect every valid specimen, rarity tier, and pick rate.
          </p>
        </div>

        <div className="space-y-3">
          {run.results.map((res) => {
            const promptObj = promptMap.get(res.promptId);
            const isExpanded = expandedPromptId === res.promptId;
            const tierMeta = TIER_META[res.tier];

            const groupedAnswers: Record<Exclude<RarityTier, 'miss'>, PromptAnswer[]> = {
              abyssal_gem: [],
              midnight: [],
              twilight: [],
              current: [],
              mirage: [],
              driftwood: [],
            };

            if (promptObj && isExpanded) {
              const q = archiveSearch.trim().toLowerCase();
              for (const ans of promptObj.answers) {
                if (
                  !q ||
                  ans.canonical.toLowerCase().includes(q) ||
                  ans.aliases?.some((a) => a.toLowerCase().includes(q))
                ) {
                  groupedAnswers[ans.tier].push(ans);
                }
              }
            }

            return (
              <div
                key={`${res.roundIndex}-${res.promptId}`}
                className="rounded-xl border border-slate-800 bg-slate-900/65 overflow-hidden"
              >
                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono text-cyan-300">#{res.roundIndex + 1}</span>
                      <span aria-hidden="true">·</span>
                      <span>{res.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${tierMeta.colorText}`}>{tierMeta.label}</span>
                    </div>

                    <div className="font-medium text-slate-100 text-base leading-snug">
                      {res.promptText}
                    </div>

                    <div className="text-sm text-slate-300">
                      Your lock:{' '}
                      <span className="font-semibold text-white">
                        {res.matchedCanonical ?? 'No answer submitted'}
                      </span>
                      {res.wasTypoCorrected && (
                        <span className="text-xs text-slate-400 ml-2">(from “{res.userInput}”)</span>
                      )}
                    </div>

                    {res.quip && (
                      <div className="text-xs text-emerald-200/90 pt-1">
                        {res.quip}
                      </div>
                    )}
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                    <div className="text-right">
                      <div className="font-mono text-lg font-bold text-white tabular-nums">
                        +{res.points} pts
                      </div>
                      <div className="font-mono text-xs text-cyan-300 tabular-nums">
                        +{res.meters.toLocaleString()} m
                      </div>
                    </div>

                    {promptObj && (
                      <button
                        type="button"
                        onClick={() => {
                          setExpandedPromptId(isExpanded ? null : res.promptId);
                          setArchiveSearch('');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/50 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <span>
                          {isExpanded ? 'Hide Archive' : `Specimen Archive (${promptObj.answers.length})`}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Expandable Specimen Archive Explorer */}
                {isExpanded && promptObj && (
                  <div className="border-t border-slate-800 bg-slate-950/70 p-5 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs text-slate-400">
                        All verified specimens for this prompt, sorted from deepest rarity to surface.
                      </div>
                      <div className="relative w-full sm:w-64">
                        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={archiveSearch}
                          onChange={(e) => setArchiveSearch(e.target.value)}
                          placeholder="Filter specimens..."
                          className="w-full rounded-lg border border-slate-800 bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {ORDERED_ARCHIVE_TIERS.map((tierKey) => {
                        const list = groupedAnswers[tierKey];
                        if (list.length === 0) return null;
                        const meta = TIER_META[tierKey];

                        return (
                          <div
                            key={tierKey}
                            className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-3.5"
                          >
                            <div className="flex items-center justify-between text-xs font-semibold mb-2.5">
                              <span className={meta.colorText}>{meta.label}</span>
                              <span className="font-mono text-slate-400 tabular-nums">
                                {meta.points} pts · {meta.meters} m
                              </span>
                            </div>
                            <ul className="space-y-1.5">
                              {list.map((ans) => {
                                const isPlayerPick = res.matchedCanonical === ans.canonical;
                                return (
                                  <li
                                    key={ans.canonical}
                                    className={`flex items-start justify-between gap-2 text-xs rounded px-2 py-1 ${
                                      isPlayerPick ? 'bg-cyan-500/15 text-cyan-100 font-semibold' : 'text-slate-300'
                                    }`}
                                  >
                                    <div>
                                      <span>{ans.canonical}</span>
                                      {isPlayerPick && (
                                        <span className="text-[11px] text-cyan-300 ml-1.5">(Your pick)</span>
                                      )}
                                      {ans.quip && (
                                        <div className="text-[11px] text-slate-400 font-normal mt-0.5">
                                          {ans.quip}
                                        </div>
                                      )}
                                    </div>
                                    <span className="font-mono text-slate-400 tabular-nums shrink-0">
                                      {ans.pickRate}%
                                    </span>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
