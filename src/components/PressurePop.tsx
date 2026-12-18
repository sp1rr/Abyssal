import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, Heart, Plus, RotateCcw, Trash2, Trophy, Users } from 'lucide-react';
import { TIER_META } from '../data/catalog';
import { PRESSURE_POP_PROMPTS } from '../data/promptsPressurePop';
import {
  BotDifficulty,
  PressurePlayer,
  PromptAnswer,
  PromptCategory,
  PromptItem,
  RarityTier,
} from '../types/game';
import { soundFX } from '../utils/audio';
import { normalizeAnswerText, validateGuess } from '../utils/validator';

const PRESSURE_SEEN_KEY = 'abyssal_pressure_seen_ids_v1';

function loadSeenPressureIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PRESSURE_SEEN_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveSeenPressureIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PRESSURE_SEEN_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

type PressurePoolFilter = PromptCategory | 'ALL' | 'PARTY';

interface PressurePopProps {
  allPrompts: PromptItem[];
  onBackHome: () => void;
}

type PartyModeType = 'pass_and_play' | 'vs_bots';
type ArenaPhase = 'SETUP' | 'PLAYING' | 'POP_INTERMISSION' | 'WINNER';

interface PassEventNotice {
  playerName: string;
  answer: string;
  tier: Exclude<RarityTier, 'miss'>;
  heartRestored: boolean;
}

function randomFuseSeconds(): number {
  return 10 + Math.floor(Math.random() * 21); // 10 to 30 seconds
}

function getHeartChargeGain(tier: Exclude<RarityTier, 'miss'>): number {
  if (tier === 'twilight') return 35;
  if (tier === 'midnight') return 55;
  if (tier === 'abyssal_gem') return 100;
  return 0;
}

export const PressurePop: React.FC<PressurePopProps> = ({ allPrompts, onBackHome }) => {
  const [phase, setPhase] = useState<ArenaPhase>('SETUP');
  const [partyMode, setPartyMode] = useState<PartyModeType>('vs_bots');
  const [humanNames, setHumanNames] = useState<string[]>(['Diver 1', 'Diver 2']);
  const [soloName, setSoloName] = useState<string>('Captain');
  const [botCount, setBotCount] = useState<number>(2);
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('twilight');
  const [categoryFilter, setCategoryFilter] = useState<PressurePoolFilter>('ALL');

  const [players, setPlayers] = useState<PressurePlayer[]>([]);
  const [activePlayerIdx, setActivePlayerIdx] = useState<number>(0);
  const [currentPrompt, setCurrentPrompt] = useState<PromptItem | null>(null);
  const [usedCanonicals, setUsedCanonicals] = useState<string[]>([]);
  const [fuseRemaining, setFuseRemaining] = useState<number>(20);
  const [guess, setGuess] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState<boolean>(false);
  const [lastPass, setLastPass] = useState<PassEventNotice | null>(null);
  const [popVictimName, setPopVictimName] = useState<string>('');
  const [promptHistoryIds, setPromptHistoryIds] = useState<string[]>(() => loadSeenPressureIds());

  const inputRef = useRef<HTMLInputElement>(null);

  const combinedPool = useMemo(() => {
    const map = new Map<string, PromptItem>();
    for (const p of PRESSURE_POP_PROMPTS) {
      map.set(p.id, p);
    }
    for (const p of allPrompts) {
      if (!map.has(p.id)) map.set(p.id, p);
    }
    return Array.from(map.values());
  }, [allPrompts]);

  const filteredPool = useMemo(() => {
    if (categoryFilter === 'PARTY') {
      return PRESSURE_POP_PROMPTS;
    }
    if (categoryFilter === 'ALL') {
      return combinedPool;
    }
    const base = combinedPool.filter((p) => p.category === categoryFilter);
    return base.length > 0 ? base : combinedPool;
  }, [combinedPool, categoryFilter]);

  const pickNextPrompt = (excludeIds: string[]): { prompt: PromptItem; nextHistory: string[] } => {
    const unseen = filteredPool.filter((p) => !excludeIds.includes(p.id));
    let nextHistory = excludeIds;

    let candidates = unseen;
    if (candidates.length === 0) {
      // Deck exhausted: keep only the 5 most recently seen IDs excluded so back-to-back repeats never happen
      const recentFive = excludeIds.slice(-Math.min(5, Math.max(0, filteredPool.length - 1)));
      nextHistory = recentFive;
      const afterReset = filteredPool.filter((p) => !recentFive.includes(p.id));
      candidates = afterReset.length > 0 ? afterReset : filteredPool;
    }

    // Prioritize unseen dedicated Pressure Pop party prompts before core Descent prompts when in ALL mode
    const unseenParty = candidates.filter((p) => p.id.startsWith('pp-'));
    const selectionPool = unseenParty.length > 0 ? unseenParty : candidates;

    const chosen = selectionPool[Math.floor(Math.random() * selectionPool.length)];
    const updatedHistory = [...nextHistory.filter((id) => id !== chosen.id), chosen.id];
    saveSeenPressureIds(updatedHistory);
    return { prompt: chosen, nextHistory: updatedHistory };
  };

  const startMatch = () => {
    const initialPlayers: PressurePlayer[] =
      partyMode === 'pass_and_play'
        ? humanNames.map((n, idx) => ({
            id: `human-${idx}`,
            name: n.trim() || `Diver ${idx + 1}`,
            isBot: false,
            hearts: 3,
            maxHearts: 3,
            heartCharge: 0,
            eliminated: false,
          }))
        : [
            {
              id: 'human-solo',
              name: soloName.trim() || 'Captain',
              isBot: false,
              hearts: 3,
              maxHearts: 3,
              heartCharge: 0,
              eliminated: false,
            },
            ...Array.from({ length: botCount }).map((_, idx) => ({
              id: `bot-${idx}`,
              name: ['Sonar Bot', 'Nautilus AI', 'Trench Mind'][idx] ?? `Bot ${idx + 1}`,
              isBot: true,
              botDifficulty,
              hearts: 3,
              maxHearts: 3,
              heartCharge: 0,
              eliminated: false,
            })),
          ];

    const { prompt: firstPrompt, nextHistory } = pickNextPrompt(promptHistoryIds);
    setPlayers(initialPlayers);
    setActivePlayerIdx(0);
    setCurrentPrompt(firstPrompt);
    setPromptHistoryIds(nextHistory);
    setUsedCanonicals([]);
    setFuseRemaining(randomFuseSeconds());
    setGuess('');
    setErrorMsg(null);
    setLastPass(null);
    setPhase('PLAYING');
    soundFX.playSonarPing();
  };

  // Hidden Fuse Ticker (ticks every 250ms for smooth passing + accurate 8s bump)
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    const interval = window.setInterval(() => {
      setFuseRemaining((prev) => {
        const next = prev - 0.25;
        if (next <= 0) {
          window.clearInterval(interval);
          handleFuseExplosion();
          return 0;
        }
        return next;
      });
    }, 250);

    return () => window.clearInterval(interval);
  }, [phase, activePlayerIdx, currentPrompt?.id]);

  // Focus human input when their turn starts
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const active = players[activePlayerIdx];
    if (active && !active.isBot) {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [phase, activePlayerIdx, players]);

  // AI Bot Turn Execution
  useEffect(() => {
    if (phase !== 'PLAYING' || !currentPrompt) return;
    const active = players[activePlayerIdx];
    if (!active || !active.isBot || active.eliminated) return;

    const diff = active.botDifficulty ?? 'twilight';
    const baseDelay =
      diff === 'surface' ? 2800 + Math.random() * 2400 : diff === 'twilight' ? 1900 + Math.random() * 1700 : 1200 + Math.random() * 1200;

    const timer = window.setTimeout(() => {
      // Pick unused answer weighted by difficulty
      const unused = currentPrompt.answers.filter(
        (a) => !usedCanonicals.includes(a.canonical)
      );

      if (unused.length === 0) return;

      // Occasional human-like choke if very few answers remain or easy bot
      const chokeChance = unused.length < 3 ? 0.45 : diff === 'surface' ? 0.12 : 0.03;
      if (Math.random() < chokeChance) {
        return; // Bot stalls until fuse pops or runs close
      }

      let preferredPool: PromptAnswer[] = unused;
      if (diff === 'surface') {
        const easy = unused.filter((a) => a.tier === 'driftwood' || a.tier === 'current' || a.tier === 'mirage');
        if (easy.length > 0) preferredPool = easy;
      } else if (diff === 'abyssal') {
        const deep = unused.filter((a) => a.tier === 'twilight' || a.tier === 'midnight' || a.tier === 'abyssal_gem');
        if (deep.length > 0) preferredPool = deep;
      }

      const chosen = preferredPool[Math.floor(Math.random() * preferredPool.length)];
      acceptValidPass(active.id, chosen);
    }, baseDelay);

    return () => window.clearTimeout(timer);
  }, [phase, activePlayerIdx, currentPrompt?.id, usedCanonicals.length]);

  const getNextAliveIndex = (list: PressurePlayer[], fromIdx: number): number => {
    for (let offset = 1; offset <= list.length; offset++) {
      const idx = (fromIdx + offset) % list.length;
      if (!list[idx].eliminated) return idx;
    }
    return fromIdx;
  };

  const acceptValidPass = (playerId: string, answer: PromptAnswer) => {
    let restoredHeart = false;
    let updatedList: PressurePlayer[] = [];

    setPlayers((prev) => {
      updatedList = prev.map((p) => {
        if (p.id !== playerId) return p;
        const chargeGain = getHeartChargeGain(answer.tier);
        let nextCharge = p.heartCharge + chargeGain;
        let nextHearts = p.hearts;

        if (nextCharge >= 100) {
          if (nextHearts < p.maxHearts) {
            nextHearts += 1;
            nextCharge -= 100;
            restoredHeart = true;
          } else {
            nextCharge = 100;
          }
        }

        return {
          ...p,
          hearts: nextHearts,
          heartCharge: nextCharge,
          lastAnswer: { text: answer.canonical, tier: answer.tier },
        };
      });
      return updatedList;
    });

    const actor = players.find((p) => p.id === playerId);
    setUsedCanonicals((prev) => [...prev, answer.canonical]);
    setGuess('');
    setErrorMsg(null);
    setLastPass({
      playerName: actor?.name ?? 'Diver',
      answer: answer.canonical,
      tier: answer.tier,
      heartRestored: restoredHeart,
    });

    if (restoredHeart) {
      soundFX.playHeartRecovered();
    } else {
      soundFX.playFusePass();
    }

    // Bump hidden fuse up to 8s if below 8s
    setFuseRemaining((prev) => (prev < 8 ? 8 : prev));

    // Advance turn to next living diver
    setActivePlayerIdx((curr) => {
      const listToUse = updatedList.length > 0 ? updatedList : players;
      return getNextAliveIndex(listToUse, curr);
    });
  };

  const handleFuseExplosion = () => {
    soundFX.playPressurePop();
    const victim = players[activePlayerIdx];
    setPopVictimName(victim?.name ?? 'Diver');

    const nextPlayers = players.map((p, idx) => {
      if (idx !== activePlayerIdx) return p;
      const remainingHearts = Math.max(0, p.hearts - 1);
      return {
        ...p,
        hearts: remainingHearts,
        eliminated: remainingHearts <= 0,
      };
    });

    setPlayers(nextPlayers);

    const alive = nextPlayers.filter((p) => !p.eliminated);
    if (alive.length <= 1) {
      setPhase('WINNER');
      soundFX.playDiveComplete();
      return;
    }

    setPhase('POP_INTERMISSION');
  };

  const handleStartNextFuseRound = () => {
    const { prompt: nextPrompt, nextHistory } = pickNextPrompt(promptHistoryIds);
    setCurrentPrompt(nextPrompt);
    setPromptHistoryIds(nextHistory);
    setUsedCanonicals([]);
    setGuess('');
    setErrorMsg(null);
    setLastPass(null);
    setActivePlayerIdx((curr) => getNextAliveIndex(players, curr));
    setFuseRemaining(randomFuseSeconds());
    setPhase('PLAYING');
    soundFX.playSonarPing();
  };

  const handleHumanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (phase !== 'PLAYING' || !currentPrompt) return;
    const active = players[activePlayerIdx];
    if (!active || active.isBot) return;

    const trimmed = guess.trim();
    if (!trimmed) {
      triggerShake('Type an answer to pass the mine!');
      return;
    }

    const res = validateGuess(trimmed, currentPrompt);
    if (!res.valid || !res.answer) {
      soundFX.playInvalidBuzz();
      triggerShake(res.reason ?? 'Not recognized in this trench!');
      setGuess('');
      inputRef.current?.focus();
      return;
    }

    const alreadyUsed = usedCanonicals.some(
      (c) => normalizeAnswerText(c) === normalizeAnswerText(res.answer!.canonical)
    );
    if (alreadyUsed) {
      soundFX.playInvalidBuzz();
      triggerShake(`"${res.answer.canonical}" was already used this round!`);
      setGuess('');
      inputRef.current?.focus();
      return;
    }

    acceptValidPass(active.id, res.answer);
  };

  const triggerShake = (msg: string) => {
    setErrorMsg(msg);
    setIsShaking(false);
    window.requestAnimationFrame(() => setIsShaking(true));
    window.setTimeout(() => setIsShaking(false), 380);
  };

  const activePlayer = players[activePlayerIdx];
  const isCriticalFuse = fuseRemaining <= 7.5;
  const winner = players.find((p) => !p.eliminated);

  // SETUP SCREEN
  if (phase === 'SETUP') {
    const categories: PressurePoolFilter[] = [
      'ALL',
      'PARTY',
      'Geography',
      'Pop Culture',
      'Science & Nature',
      'Food & Drink',
      'Sports & Games',
      'Words & Lexicon',
    ];
    const unseenCount = filteredPool.filter((p) => !promptHistoryIds.includes(p.id)).length;

    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8">
        <div className="mb-6">
          <button
            type="button"
            onClick={onBackHome}
            className="text-sm text-slate-400 hover:text-white transition-colors font-medium"
          >
            ← Back to Harbor
          </button>
        </div>

        <div className="rounded-xl border border-cyan-500/25 bg-slate-900/75 p-6 sm:p-8 space-y-7">
          <div>
            <div className="text-xs font-medium text-cyan-300 mb-1">Local Hot-Potato Arena</div>
            <h1 className="font-display text-3xl font-bold text-white">Pressure Pop</h1>
            <p className="text-sm text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
              Share one prompt and pass a hidden 10–30 second pressure mine by naming valid, unused answers.
              Land Twilight, Midnight, or Abyssal Gem picks to charge back lost hearts.
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-400 block">Crew Mode</label>
            <div className="inline-flex rounded-lg bg-slate-950/80 p-1 border border-slate-800">
              <button
                type="button"
                onClick={() => setPartyMode('vs_bots')}
                className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  partyMode === 'vs_bots'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Bot className="w-4 h-4" />
                <span>Solo vs. AI Bots</span>
              </button>
              <button
                type="button"
                onClick={() => setPartyMode('pass_and_play')}
                className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  partyMode === 'pass_and_play'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Pass & Play (2–6)</span>
              </button>
            </div>
          </div>

          {/* Crew Configuration */}
          {partyMode === 'vs_bots' ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <label className="text-xs font-medium text-slate-400 block mb-1.5">Your Callsign</label>
                <input
                  type="text"
                  value={soloName}
                  onChange={(e) => setSoloName(e.target.value)}
                  maxLength={18}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-400 block mb-1.5">AI Opponents</label>
                <div className="flex gap-2">
                  {[1, 2, 3].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setBotCount(count)}
                      className={`flex-1 rounded-lg border py-2.5 text-sm font-mono font-semibold transition-colors cursor-pointer ${
                        botCount === count
                          ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                          : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                      }`}
                    >
                      {count} Bot{count > 1 ? 's' : ''}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-400 block mb-1.5">Bot Skill</label>
                <div className="flex gap-1.5">
                  {(['surface', 'twilight', 'abyssal'] as BotDifficulty[]).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setBotDifficulty(diff)}
                      className={`flex-1 rounded-lg border py-2.5 px-2 text-xs font-medium capitalize transition-colors cursor-pointer ${
                        botDifficulty === diff
                          ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                          : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-400">
                  Players ({humanNames.length}/6)
                </label>
                {humanNames.length < 6 && (
                  <button
                    type="button"
                    onClick={() => setHumanNames([...humanNames, `Diver ${humanNames.length + 1}`])}
                    className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Player</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {humanNames.map((name, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => {
                        const copy = [...humanNames];
                        copy[idx] = e.target.value;
                        setHumanNames(copy);
                      }}
                      maxLength={18}
                      placeholder={`Diver ${idx + 1}`}
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
                    />
                    {humanNames.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setHumanNames(humanNames.filter((_, i) => i !== idx))}
                        className="p-2.5 rounded-lg border border-slate-800 text-slate-400 hover:text-rose-300 hover:border-rose-500/40 cursor-pointer"
                        aria-label={`Remove player ${idx + 1}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Category Filter */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="text-xs font-medium text-slate-400">Prompt Pool</label>
              <span className="text-[11px] font-mono text-cyan-300/90 tabular-nums">
                {unseenCount}/{filteredPool.length} fresh prompts in deck
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    categoryFilter === cat
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  {cat === 'ALL'
                    ? `All Party & Ocean (${combinedPool.length})`
                    : cat === 'PARTY'
                      ? `Party Deck (${PRESSURE_POP_PROMPTS.length})`
                      : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between gap-4">
            <div className="text-xs text-slate-400">
              3 Hearts each · Minimum 8s fuse on pass · Non-repeating shuffle deck
            </div>
            <button
              type="button"
              onClick={startMatch}
              className="rounded-lg bg-cyan-400 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start Pressure Pop
            </button>
          </div>
        </div>
      </div>
    );
  }

  // WINNER SCREEN
  if (phase === 'WINNER') {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-12">
        <div className="rounded-xl border border-emerald-400/35 bg-slate-900/80 p-8 text-center space-y-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 mx-auto">
            <Trophy className="w-8 h-8" />
          </div>
          <div>
            <div className="text-xs font-medium text-emerald-300 mb-1">Last Diver Floating</div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
              {winner?.name ?? 'Survivor'} Wins!
            </h1>
            <p className="text-sm text-slate-300 mt-2">
              Survived the crushing pressure with {winner?.hearts ?? 1} heart{(winner?.hearts ?? 1) > 1 ? 's' : ''} intact.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={startMatch}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Again</span>
            </button>
            <button
              type="button"
              onClick={() => setPhase('SETUP')}
              className="rounded-lg border border-slate-700 bg-slate-950 px-5 py-3 text-sm font-medium text-slate-200 hover:border-cyan-400/40 transition-colors cursor-pointer"
            >
              Change Crew Setup
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ACTIVE ARENA & INTERMISSION
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setPhase('SETUP')}
          className="text-sm text-slate-400 hover:text-white transition-colors font-medium"
        >
          ← Exit Match
        </button>
        <div className="text-xs text-slate-400 font-mono tabular-nums">
          {usedCanonicals.length} Answer{usedCanonicals.length === 1 ? '' : 's'} Locked This Fuse
        </div>
      </div>

      {/* Player Roster Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {players.map((p, idx) => {
          const isTurn = idx === activePlayerIdx && phase === 'PLAYING';
          return (
            <div
              key={p.id}
              className={`rounded-xl border p-3.5 transition-all ${
                p.eliminated
                  ? 'border-slate-800/60 bg-slate-950/40 opacity-45'
                  : isTurn
                    ? 'border-cyan-400 bg-cyan-950/40'
                    : 'border-slate-800 bg-slate-900/60'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-2">
                <span className="text-sm font-semibold text-white truncate">{p.name}</span>
                {p.isBot && <Bot className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
              </div>

              {/* Hearts */}
              <div className="flex items-center gap-1 mb-2" aria-label={`${p.hearts} hearts`}>
                {Array.from({ length: p.maxHearts }).map((_, hIdx) => (
                  <Heart
                    key={hIdx}
                    className={`w-4 h-4 ${
                      hIdx < p.hearts ? 'text-rose-400 fill-rose-400' : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>

              {/* Heart Charge Meter */}
              <div>
                <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                  <span>Heart Charge</span>
                  <span className="font-mono tabular-nums">{p.heartCharge}%</span>
                </div>
                <div className="h-1 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-300"
                    style={{ width: `${p.heartCharge}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Center Pressure Mine + Prompt Card */}
      <div className="rounded-xl border border-cyan-500/25 bg-slate-900/75 p-6 sm:p-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Pulsing Deep-Sea Pressure Mine SVG (NO exact timer shown!) */}
          <div className="md:col-span-4 flex flex-col items-center justify-center py-4">
            <div className="relative flex items-center justify-center w-36 h-36">
              <div
                className={`absolute inset-2 rounded-full border-2 ${
                  phase === 'POP_INTERMISSION'
                    ? 'border-rose-500/70'
                    : isCriticalFuse
                      ? 'border-rose-400/60 animate-sonar-ring'
                      : 'border-cyan-400/40 animate-sonar-ring'
                }`}
              />
              <svg
                viewBox="0 0 120 120"
                className={`w-32 h-32 ${
                  phase === 'POP_INTERMISSION'
                    ? 'scale-105'
                    : isCriticalFuse
                      ? 'animate-pressure-critical'
                      : 'animate-pressure-breathe'
                }`}
                aria-hidden="true"
              >
                {/* Pressure Mine Spikes */}
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                  <g key={deg} transform={`rotate(${deg} 60 60)`}>
                    <line
                      x1="60"
                      y1="14"
                      x2="60"
                      y2="26"
                      stroke={isCriticalFuse || phase === 'POP_INTERMISSION' ? '#fb7185' : '#38bdf8'}
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    <circle
                      cx="60"
                      cy="12"
                      r="3.5"
                      fill={isCriticalFuse || phase === 'POP_INTERMISSION' ? '#fda4af' : '#7dd3fc'}
                    />
                  </g>
                ))}
                {/* Mine Shell */}
                <circle
                  cx="60"
                  cy="60"
                  r="34"
                  fill={isCriticalFuse || phase === 'POP_INTERMISSION' ? '#3b0a18' : '#082032'}
                  stroke={isCriticalFuse || phase === 'POP_INTERMISSION' ? '#fb7185' : '#22d3ee'}
                  strokeWidth="3"
                />
                {/* Inner Pressure Core */}
                <circle
                  cx="60"
                  cy="60"
                  r="14"
                  fill={isCriticalFuse || phase === 'POP_INTERMISSION' ? '#f43f5e' : '#06b6d4'}
                  fillOpacity="0.85"
                />
                <circle cx="56" cy="55" r="4" fill="#ffffff" fillOpacity="0.6" />
              </svg>
            </div>
            <div
              className={`text-xs font-semibold mt-1 ${
                phase === 'POP_INTERMISSION'
                  ? 'text-rose-300'
                  : isCriticalFuse
                    ? 'text-rose-300'
                    : 'text-cyan-300'
              }`}
            >
              {phase === 'POP_INTERMISSION'
                ? 'Hull Pressure Popped!'
                : isCriticalFuse
                  ? 'Critical Pressure — Pass Now!'
                  : 'Pressure Building...'}
            </div>
          </div>

          {/* Prompt & Input / Intermission */}
          <div className="md:col-span-8 space-y-5">
            {currentPrompt && (
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-cyan-300 mb-2">
                  <span>{currentPrompt.category}</span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-slate-300">
                    Hot Seat: <strong className="text-white">{activePlayer?.name}</strong>
                  </span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-snug">
                  {currentPrompt.prompt}
                </h2>
              </div>
            )}

            {lastPass && phase === 'PLAYING' && (
              <div className="rounded-lg border border-slate-800 bg-slate-950/60 px-4 py-2.5 text-xs text-slate-300 flex flex-wrap items-center gap-2">
                <span>
                  <strong className="text-white">{lastPass.playerName}</strong> passed with{' '}
                  <strong className={TIER_META[lastPass.tier].colorText}>{lastPass.answer}</strong> (
                  {TIER_META[lastPass.tier].label})
                </span>
                {lastPass.heartRestored && (
                  <span className="text-emerald-300 font-semibold">· +1 Heart Restored!</span>
                )}
              </div>
            )}

            {phase === 'PLAYING' && activePlayer && (
              <>
                {activePlayer.isBot ? (
                  <div className="rounded-lg border border-slate-700/70 bg-slate-950/60 px-5 py-4 text-sm text-cyan-200 flex items-center gap-3">
                    <Bot className="w-5 h-5 text-cyan-300 shrink-0" />
                    <span>{activePlayer.name} is scanning the trench for an unused answer...</span>
                  </div>
                ) : (
                  <form onSubmit={handleHumanSubmit} className="space-y-2.5">
                    <div className={`flex flex-col sm:flex-row gap-3 ${isShaking ? 'animate-shake' : ''}`}>
                      <input
                        ref={inputRef}
                        type="text"
                        value={guess}
                        onChange={(e) => {
                          setGuess(e.target.value);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        placeholder={`${activePlayer.name}: type an unused valid answer...`}
                        autoComplete="off"
                        autoCorrect="off"
                        spellCheck={false}
                        className="flex-1 rounded-lg border border-cyan-500/40 bg-slate-950 px-4 py-3.5 text-base text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/50"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-cyan-400 px-6 py-3.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Pass Mine
                      </button>
                    </div>
                    {errorMsg && <div className="text-sm text-rose-300">{errorMsg}</div>}
                  </form>
                )}
              </>
            )}

            {phase === 'POP_INTERMISSION' && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-5 space-y-4">
                <div>
                  <div className="font-display text-xl font-bold text-rose-200">
                    {popVictimName} took the Pressure Pop! (−1 Heart)
                  </div>
                  {currentPrompt && (
                    <p className="text-xs text-rose-100/80 mt-1">
                      Unused gems from that prompt:{' '}
                      {currentPrompt.answers
                        .filter((a) => !usedCanonicals.includes(a.canonical))
                        .slice(0, 4)
                        .map((a) => a.canonical)
                        .join(' · ')}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleStartNextFuseRound}
                  className="rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300 transition-colors cursor-pointer"
                >
                  Deploy Next Fuse
                </button>
              </div>
            )}

            {/* Recently Used Answers Strip */}
            {usedCanonicals.length > 0 && (
              <div className="pt-2">
                <div className="text-[11px] text-slate-400 mb-1.5">Already Used This Round:</div>
                <div className="text-xs text-slate-300 leading-relaxed">
                  {usedCanonicals.join(' · ')}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
