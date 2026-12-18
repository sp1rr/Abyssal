import React from 'react';
import { getOceanZoneForMeters, OCEAN_ZONES } from '../data/catalog';
import { CompanionId } from '../types/game';
import { CompanionArtwork } from './CompanionArtwork';

interface DepthGaugeProps {
  meters: number;
  maxMeters: number;
  companionId: CompanionId;
  roundCurrent: number;
  roundTotal: number;
}

export const DepthGauge: React.FC<DepthGaugeProps> = ({
  meters,
  maxMeters,
  companionId,
  roundCurrent,
  roundTotal,
}) => {
  const clampedMeters = Math.min(maxMeters, Math.max(0, meters));
  const pct = maxMeters > 0 ? Math.min(94, Math.max(4, (clampedMeters / maxMeters) * 90 + 4)) : 4;
  const currentZone = getOceanZoneForMeters(clampedMeters);

  return (
    <>
      {/* Mobile / Compact Horizontal Depth Bar */}
      <div className="lg:hidden rounded-xl border border-cyan-500/20 bg-slate-950/60 p-3.5">
        <div className="flex items-center justify-between gap-4 mb-2.5">
          <div>
            <div className="text-xs text-slate-400">
              {currentZone.name} · Round {roundCurrent} of {roundTotal}
            </div>
            <div className="font-mono text-xl font-bold text-cyan-200 tabular-nums">
              {clampedMeters.toLocaleString()} m
            </div>
          </div>
          <CompanionArtwork id={companionId} size={40} className="animate-float-gentle" />
        </div>
        <div className="relative h-2 w-full rounded-full bg-slate-900 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 via-teal-400 to-emerald-400 transition-all duration-700 ease-out"
            style={{ width: `${Math.max(4, (clampedMeters / Math.max(1, maxMeters)) * 100)}%` }}
          />
        </div>
      </div>

      {/* Desktop Vertical Bathysphere Gauge */}
      <aside className="hidden lg:flex flex-col rounded-xl border border-cyan-500/20 bg-slate-950/55 p-5 h-full min-h-[500px] justify-between">
        <div>
          <div className="text-xs font-medium text-cyan-300/80 mb-1">Depth Telemetry</div>
          <div className="font-mono text-3xl font-bold text-slate-50 tabular-nums tracking-tight">
            {clampedMeters.toLocaleString()} m
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {currentZone.name} · {roundCurrent}/{roundTotal} Prompts
          </div>
        </div>

        <div className="relative my-5 flex-1 min-h-[300px] rounded-lg border border-slate-800/80 bg-gradient-to-b from-[#0a2a42] via-[#061829] to-[#02060d] overflow-hidden p-3 flex">
          {/* Zone markers */}
          <div className="flex flex-col justify-between flex-1 pr-2 py-1 z-10">
            {OCEAN_ZONES.map((zone) => {
              const isActive = zone.name === currentZone.name;
              return (
                <div
                  key={zone.name}
                  className={`flex items-center justify-between text-[11px] transition-colors ${
                    isActive ? 'text-cyan-200 font-semibold' : 'text-slate-500'
                  }`}
                >
                  <span className="truncate">{zone.name.replace(' Zone', '')}</span>
                  <span className="font-mono tabular-nums text-[10px]">
                    {zone.minMeters.toLocaleString()}m
                  </span>
                </div>
              );
            })}
          </div>

          {/* Bathysphere Descent Track */}
          <div className="relative w-12 shrink-0 flex justify-center border-l border-slate-800/70">
            <div className="w-0.5 h-full bg-slate-800/90 rounded-full" />
            <div
              className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-700 ease-out"
              style={{ top: `${pct}%` }}
            >
              <div className="relative flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-cyan-400/20 blur-md" />
                <CompanionArtwork id={companionId} size={42} className="animate-float-gentle relative" />
              </div>
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-400 leading-relaxed">
          {currentZone.description}
        </div>
      </aside>
    </>
  );
};
