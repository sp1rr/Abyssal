import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Compass, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { TIER_META } from '../data/catalog';
import { ActiveRunState, CompanionId, PromptItem, RoundResult } from '../types/game';
import { soundFX } from '../utils/audio';
import { validateGuess } from '../utils/validator';
import { DepthGauge } from './DepthGauge';

interface DescentGameProps {
  initialRun: ActiveRunState;
  prompts: PromptItem[];
  companionId: CompanionId;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onUpdateProgressRun: (run: ActiveRunState) => void;
  onFinishRun: (completedRun: ActiveRunState) => void;
  onExitRun: () => void;
}

type RoundPhase = 'READ_WINDOW' | 'ACTIVE_INPUT' | 'REVEAL';

const READ_WINDOW_SECONDS = 3;
const SHOT_CLOCK_SECONDS = 25;

export const DescentGame: React.FC<DescentGameProps> = ({
  initialRun,
  prompts,
  companionId,
  soundEnabled,
  onToggleSound,
  onUpdateProgressRun,
  onFinishRun,
  onExitRun,
}) => {
  const [runState, setRunState] = useState<ActiveRunState>(initialRun);
  const [phase, setPhase] = useState<RoundPhase>('READ_WINDOW');
  const [readLeft, setReadLeft] = useState<number>(READ_WINDOW_SECONDS);
  const [clockLeft, setClockLeft] = useState<number>(SHOT_CLOCK_SECONDS);
  const [guess, setGuess] = useState<string>('');
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState<boolean>(false);
  const [latestResult, setLatestResult] = useState<RoundResult | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const currentPrompt = prompts[runState.currentRoundIndex];
  const maxMeters = prompts.length * 1000;

  // Trigger sonar ping when a new prompt enters READ_WINDOW
  useEffect(() => {
    if (!currentPrompt) return;
    setPhase('READ_WINDOW');
    setReadLeft(READ_WINDOW_SECONDS);
    setClockLeft(SHOT_CLOCK_SECONDS);
    setGuess('');
    setFeedbackError(null);
    setLatestResult(null);
    soundFX.playSonarPing();
  }, [runState.currentRoundIndex, currentPrompt?.id]);

  // 3-second Read Window countdown
  useEffect(() => {
    if (phase !== 'READ_WINDOW') return;
    const timer = window.setInterval(() => {
      setReadLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setPhase('ACTIVE_INPUT');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  // Auto-focus input when unlocked
  useEffect(() => {
    if (phase === 'ACTIVE_INPUT') {
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 40);
    }
  }, [phase]);

  // 25-second Shot Clock countdown (disabled in Zen mode)
  useEffect(() => {
    if (phase !== 'ACTIVE_INPUT' || runState.zenMode || !currentPrompt) return;

    const timer = window.setInterval(() => {
      setClockLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          handleTimeoutMiss();
          return 0;
        }
        if (prev <= 6) {
          soundFX.playCountdownTick(prev <= 4);
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase, runState.zenMode, currentPrompt?.id]);

  const recordRoundOutcome = (result: RoundResult) => {
    const nextResults = [...runState.results, result];
    const totalPoints = nextResults.reduce((sum, r) => sum + r.points, 0);
    const totalMeters = nextResults.reduce((sum, r) => sum + r.meters, 0);

    const updated: ActiveRunState = {
      ...runState,
      results: nextResults,
      totalPoints,
      totalMeters,
    };

    setRunState(updated);
    setLatestResult(result);
    setPhase('REVEAL');
    soundFX.playTierReveal(result.tier);
    onUpdateProgressRun(updated);
  };

  const handleTimeoutMiss = () => {
    if (!currentPrompt) return;
    const result: RoundResult = {
      roundIndex: runState.currentRoundIndex,
      promptId: currentPrompt.id,
      promptText: currentPrompt.prompt,
      category: currentPrompt.category,
      userInput: '',
      matchedCanonical: null,
      tier: 'miss',
      points: 0,
      meters: 0,
      wasTypoCorrected: false,
      timeRemainingSec: 0,
    };
    recordRoundOutcome(result);
  };

  const handleSubmitGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (phase !== 'ACTIVE_INPUT' || !currentPrompt) return;

    const trimmed = guess.trim();
    if (!trimmed) {
      setFeedbackError('Type an answer first.');
      triggerShake();
      return;
    }

    const validation = validateGuess(trimmed, currentPrompt);
    if (!validation.valid || !validation.answer) {
      soundFX.playInvalidBuzz();
      setFeedbackError(validation.reason ?? 'Not recognized in this trench — try again.');
      setGuess('');
      triggerShake();
      inputRef.current?.focus();
      return;
    }

    const tierInfo = TIER_META[validation.answer.tier];
    const result: RoundResult = {
      roundIndex: runState.currentRoundIndex,
      promptId: currentPrompt.id,
      promptText: currentPrompt.prompt,
      category: currentPrompt.category,
      userInput: trimmed,
      matchedCanonical: validation.answer.canonical,
      tier: validation.answer.tier,
      points: tierInfo.points,
      meters: tierInfo.meters,
      wasTypoCorrected: validation.wasTypoCorrected,
      quip: validation.answer.quip,
      timeRemainingSec: runState.zenMode ? SHOT_CLOCK_SECONDS : clockLeft,
    };

    recordRoundOutcome(result);
  };

  const triggerShake = () => {
    setIsShaking(false);
    window.requestAnimationFrame(() => {
      setIsShaking(true);
    });
    window.setTimeout(() => setIsShaking(false), 380);
  };

  const handleAdvance = () => {
    const nextIndex = runState.currentRoundIndex + 1;
    if (nextIndex >= prompts.length) {
      const completed: ActiveRunState = {
        ...runState,
        completedAt: new Date().toISOString(),
      };
      soundFX.playDiveComplete();
      onFinishRun(completed);
      return;
    }

    const nextState: ActiveRunState = {
      ...runState,
      currentRoundIndex: nextIndex,
    };
    setRunState(nextState);
    onUpdateProgressRun(nextState);
  };

  // Sample hidden gems to preview on a Miss reveal
  const missedSampleGems = useMemo(() => {
    if (!currentPrompt) return [];
    const gems = currentPrompt.answers.filter((a) => a.tier === 'abyssal_gem');
    const mids = currentPrompt.answers.filter((a) => a.tier === 'midnight').slice(0, 2);
    return [...gems, ...mids].slice(0, 3);
  }, [currentPrompt]);

  if (!currentPrompt) return null;

  const isLastRound = runState.currentRoundIndex + 1 >= prompts.length;
  const clockPct = (clockLeft / SHOT_CLOCK_SECONDS) * 100;
  const matchedAnswerObj = latestResult?.matchedCanonical
    ? currentPrompt.answers.find((a) => a.canonical === latestResult.matchedCanonical)
    : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-8">
      {/* Subtle Top Dive Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3 text-sm text-slate-300">
          <button
            type="button"
            onClick={onExitRun}
            className="text-slate-400 hover:text-slate-100 transition-colors font-medium py-1.5 px-2 -ml-2 rounded-lg focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            ← Back to Harbor
          </button>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="font-medium text-slate-200">
            {runState.mode === 'daily'
              ? `Daily Descent`
              : runState.mode === 'archive'
                ? `Archive · ${runState.dateKey}`
                : runState.mode === 'endless'
                  ? `Endless Dive #${runState.endlessNumber}`
                  : runState.packTitle ?? 'Themed Expedition'}
          </span>
          {runState.zenMode && (
            <>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-teal-300 text-xs font-medium">Untimed Zen Mode</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:border-cyan-500/40 transition-colors whitespace-nowrap shrink-0"
          aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
        >
          {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-cyan-300" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
          <span>{soundEnabled ? 'Sonar Audio On' : 'Audio Muted'}</span>
        </button>
      </div>

      {/* Main 2-Column Gameplay Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left/Top: Depth Gauge */}
        <div className="lg:col-span-4">
          <DepthGauge
            meters={runState.totalMeters}
            maxMeters={maxMeters}
            companionId={companionId}
            roundCurrent={runState.currentRoundIndex + 1}
            roundTotal={prompts.length}
          />
        </div>

        {/* Right/Main: Active Prompt Deck */}
        <div className="lg:col-span-8 flex flex-col">
          <div className="flex-1 rounded-xl border border-cyan-500/20 bg-slate-900/75 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              {/* Round & Category Metadata (Zero-pill clean inline typography) */}
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div className="flex items-center gap-2 text-xs font-medium text-cyan-300">
                  <span>Prompt {runState.currentRoundIndex + 1} of {prompts.length}</span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-slate-300">{currentPrompt.category}</span>
                </div>

                {/* Timer Readout */}
                {phase === 'READ_WINDOW' && (
                  <div className="flex items-center gap-2 text-xs font-mono text-amber-300 tabular-nums">
                    <Compass className="w-4 h-4" />
                    <span>Reading prompt · unlocks in {readLeft}s</span>
                  </div>
                )}
                {phase === 'ACTIVE_INPUT' && !runState.zenMode && (
                  <div
                    className={`flex items-center gap-2 text-sm font-mono font-semibold tabular-nums ${
                      clockLeft <= 6 ? 'text-rose-400' : 'text-cyan-300'
                    }`}
                  >
                    <Clock className="w-4 h-4" />
                    <span>{clockLeft}s</span>
                  </div>
                )}
                {phase === 'ACTIVE_INPUT' && runState.zenMode && (
                  <div className="text-xs font-mono text-teal-300">Untimed</div>
                )}
              </div>

              {/* Progress / Shot Clock Bar */}
              <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden mb-7">
                {phase === 'READ_WINDOW' && (
                  <div
                    className="h-full bg-amber-400 transition-all duration-1000 ease-linear"
                    style={{ width: `${(readLeft / READ_WINDOW_SECONDS) * 100}%` }}
                  />
                )}
                {phase === 'ACTIVE_INPUT' && !runState.zenMode && (
                  <div
                    className={`h-full transition-all duration-1000 ease-linear ${
                      clockLeft <= 6 ? 'bg-rose-400' : 'bg-cyan-400'
                    }`}
                    style={{ width: `${clockPct}%` }}
                  />
                )}
                {(phase === 'REVEAL' || (phase === 'ACTIVE_INPUT' && runState.zenMode)) && (
                  <div className="h-full bg-teal-400/60 w-full" />
                )}
              </div>

              {/* Prompt Headline */}
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white leading-snug mb-3">
                {currentPrompt.prompt}
              </h2>
              {currentPrompt.constraintNote && (
                <p className="text-sm text-slate-400 mb-6 leading-relaxed">
                  {currentPrompt.constraintNote}
                </p>
              )}
            </div>

            {/* Interactive Zone */}
            <div className="mt-4">
              {phase === 'READ_WINDOW' && (
                <div className="rounded-lg border border-slate-700/70 bg-slate-950/60 px-5 py-5 text-center">
                  <div className="text-sm font-medium text-slate-300">
                    Scan the trench carefully — input unlocks in{' '}
                    <span className="font-mono font-bold text-amber-300 tabular-nums">{readLeft}</span>s
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Think past the obvious first answer to dive deeper.
                  </p>
                </div>
              )}

              {phase === 'ACTIVE_INPUT' && (
                <form onSubmit={handleSubmitGuess} className="space-y-3">
                  <div className={`flex flex-col sm:flex-row gap-3 ${isShaking ? 'animate-shake' : ''}`}>
                    <input
                      ref={inputRef}
                      type="text"
                      value={guess}
                      onChange={(e) => {
                        setGuess(e.target.value);
                        if (feedbackError) setFeedbackError(null);
                      }}
                      placeholder="Type a rare valid answer..."
                      autoComplete="off"
                      autoCorrect="off"
                      spellCheck={false}
                      className={`flex-1 rounded-lg border bg-slate-950/90 px-4 py-3.5 text-base text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 transition-colors ${
                        feedbackError
                          ? 'border-rose-500/70 focus:ring-rose-400/50'
                          : 'border-cyan-500/35 focus:ring-cyan-400/50'
                      }`}
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-cyan-400 px-6 py-3.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Lock Answer
                    </button>
                  </div>

                  {feedbackError ? (
                    <div className="flex items-center gap-2 text-sm text-rose-300">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{feedbackError}</span>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400">
                      Wrong guesses don’t end the round — keep searching until the clock runs out.
                    </div>
                  )}
                </form>
              )}

              {phase === 'REVEAL' && latestResult && (
                <div className="space-y-5 pt-2">
                  {/* Tier Reveal Banner */}
                  <div
                    className={`rounded-xl border p-5 ${TIER_META[latestResult.tier].colorBg} ${
                      TIER_META[latestResult.tier].colorBorder
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-1">
                          {latestResult.tier === 'abyssal_gem' ? (
                            <Sparkles className="w-4 h-4 text-emerald-300" />
                          ) : latestResult.tier === 'miss' ? (
                            <Clock className="w-4 h-4 text-rose-300" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-cyan-300" />
                          )}
                          <span className={TIER_META[latestResult.tier].colorText}>
                            {TIER_META[latestResult.tier].label}
                          </span>
                          {matchedAnswerObj && (
                            <>
                              <span className="text-slate-600" aria-hidden="true">·</span>
                              <span className="text-slate-300 font-mono tabular-nums">
                                Picked by {matchedAnswerObj.pickRate}% of divers
                              </span>
                            </>
                          )}
                        </div>

                        <div className="font-display text-2xl font-bold text-white">
                          {latestResult.matchedCanonical ?? 'Time Expired — No Lock'}
                        </div>

                        {latestResult.wasTypoCorrected && (
                          <div className="text-xs text-cyan-300/90 mt-1">
                            Matched your entry “{latestResult.userInput}” with fuzzy typo tolerance.
                          </div>
                        )}
                      </div>

                      <div className="text-right">
                        <div className="font-mono text-2xl font-bold text-white tabular-nums">
                          +{latestResult.points} pts
                        </div>
                        <div className="font-mono text-sm text-cyan-200/90 tabular-nums">
                          +{latestResult.meters.toLocaleString()} m
                        </div>
                      </div>
                    </div>

                    {/* Tier Explanation / Mirage Trap / Abyssal Gem Quip */}
                    {latestResult.tier === 'mirage' && (
                      <div className="mt-4 pt-3.5 border-t border-amber-400/20 text-sm text-amber-100/90 leading-relaxed">
                        <span className="font-semibold text-amber-300">Mirage Trap Triggered: </span>
                        {latestResult.quip ??
                          'This is a famously "clever" answer that too many trivia players rush to pick, capping your depth at 150 m.'}
                      </div>
                    )}

                    {latestResult.tier === 'abyssal_gem' && latestResult.quip && (
                      <div className="mt-4 pt-3.5 border-t border-emerald-400/25 text-sm text-emerald-100 leading-relaxed">
                        {latestResult.quip}
                      </div>
                    )}

                    {latestResult.tier !== 'mirage' &&
                      latestResult.tier !== 'abyssal_gem' &&
                      latestResult.tier !== 'miss' && (
                        <div className="mt-3 text-xs text-slate-300/85">
                          {TIER_META[latestResult.tier].description}
                        </div>
                      )}

                    {latestResult.tier === 'miss' && missedSampleGems.length > 0 && (
                      <div className="mt-4 pt-3.5 border-t border-rose-400/20 text-xs text-rose-100/90">
                        Deep specimens hidden here:{' '}
                        <span className="font-semibold">
                          {missedSampleGems.map((g) => g.canonical).join(' · ')}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Advance Action */}
                  <div className="flex items-center justify-between gap-4">
                    <div className="text-xs text-slate-400 font-mono tabular-nums">
                      Run Total: {runState.totalPoints} pts ({runState.totalMeters.toLocaleString()} m)
                    </div>
                    <button
                      type="button"
                      onClick={handleAdvance}
                      autoFocus
                      className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{isLastRound ? 'Open Sonar Log' : 'Next Prompt'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
