import React, { useState } from 'react';
import { FACTION_INFO, HORN_OPTIONS, PAINT_COLORS } from '../data/sandboxData';
import { getVehicleSpec, VEHICLE_CATALOG } from '../data/vehicles';
import { playHorn } from '../engine/audioEngine';
import type { GameState, HornSoundId, VehicleTypeId, WorldVehicle } from '../types/game';

interface AutoShopModalProps {
  state: GameState;
  activeVehicle: WorldVehicle | null;
  onRepair: (cost: number) => void;
  onRepaint: (typeId: VehicleTypeId, hex: string, cost: number) => void;
  onUpgradeSpeed: (typeId: VehicleTypeId, cost: number) => void;
  onSetHorn: (typeId: VehicleTypeId, horn: HornSoundId, cost: number) => void;
  onClose: () => void;
}

export const AutoShopModal: React.FC<AutoShopModalProps> = ({
  state,
  activeVehicle,
  onRepair,
  onRepaint,
  onUpgradeSpeed,
  onSetHorn,
  onClose,
}) => {
  const landTypes = VEHICLE_CATALOG.filter(
    (v) => v.category === 'land' && state.unlockedVehicles.includes(v.id)
  );
  const defaultType: VehicleTypeId =
    activeVehicle && activeVehicle.category === 'land' ? activeVehicle.typeId : 'bike';
  const [selectedType, setSelectedType] = useState<VehicleTypeId>(defaultType);
  const [feedback, setFeedback] = useState<string>('');

  const spec = getVehicleSpec(selectedType);
  const custom = state.vehicleCustoms[selectedType] ?? { speedLevel: 0, hornSound: 'classic' };

  const isEngineer = state.career === 'engineer';
  const repairCost = isEngineer ? 0 : 20;
  const paintCost = isEngineer ? Math.round(35 * 0.7) : 35;
  const speedCost = isEngineer ? Math.round(80 * 0.7) : 80;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border-4 border-slate-700 bg-white p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-900">🔧 潮流修車噴漆廠</h2>
            <p className="text-xs font-bold text-slate-500">
              維修車身、為愛車或大尺寸自行車換色改裝（停回私人車庫會永久保留！）
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-xl bg-amber-100 px-3 py-1 text-sm font-black text-amber-900">
              🪙 {state.coins}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-100 px-3 py-1.5 text-sm font-black text-slate-600 hover:bg-slate-200"
            >
              ✕ 離開
            </button>
          </div>
        </div>

        {state.whistleStars > 0 && (
          <div className="mb-3 rounded-2xl border-2 border-amber-400 bg-amber-50 px-4 py-2.5 text-xs font-black text-amber-900">
            🔔 目前有 {state.whistleStars} 顆禮貌督察哨子星！花 🪙 {paintCost} 幫座駕重新噴漆換色即可「瞬間消星」！
          </div>
        )}

        {feedback && (
          <div className="mb-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-800">
            ✨ {feedback}
          </div>
        )}

        {/* Vehicle selector */}
        <div className="mb-4">
          <div className="mb-1.5 text-xs font-black text-slate-600">選擇要改裝的載具：</div>
          <div className="flex flex-wrap gap-1.5">
            {landTypes.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedType(v.id)}
                className={`rounded-xl border-2 px-2.5 py-1.5 text-xs font-black transition ${
                  selectedType === v.id
                    ? 'border-blue-600 bg-blue-50 text-blue-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {v.icon} {v.name}
              </button>
            ))}
          </div>
        </div>

        {/* Maintenance & Speed Upgrade Row */}
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-3.5">
            <div className="text-sm font-black text-slate-900">🛠️ 車身全面維修 & 加滿油</div>
            <p className="mt-1 text-xs font-bold text-slate-600">
              {activeVehicle
                ? `目前油量 ${Math.round(activeVehicle.fuel)}% · 車況 ${Math.round(activeVehicle.hp)}%`
                : '把車輛開過來即可直接修復車況至 100%'}
            </p>
            <button
              type="button"
              disabled={!activeVehicle || state.coins < repairCost}
              onClick={() => {
                onRepair(repairCost);
                setFeedback('愛車已維修至 100% 並加滿油！');
              }}
              className="mt-2.5 w-full rounded-xl bg-emerald-600 py-2 text-xs font-black text-white hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500"
            >
              維修保養（🪙 {repairCost}）
            </button>
          </div>

          <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-50 p-3.5">
            <div className="text-sm font-black text-indigo-950">🚀 渦輪速度升級（{spec.name}）</div>
            <p className="mt-1 text-xs font-bold text-indigo-800">
              {custom.speedLevel >= 1
                ? '已安裝渦輪加速套件！最高速度 +18%！'
                : '強化引擎與齒輪，讓最高速度提升 18%，衝特技跳台更輕鬆！'}
            </p>
            <button
              type="button"
              disabled={custom.speedLevel >= 1 || state.coins < speedCost}
              onClick={() => {
                onUpgradeSpeed(selectedType, speedCost);
                setFeedback(`「${spec.name}」渦輪速度升級完成！`);
              }}
              className="mt-2.5 w-full rounded-xl bg-indigo-600 py-2 text-xs font-black text-white hover:bg-indigo-700 disabled:bg-slate-300 disabled:text-slate-500"
            >
              {custom.speedLevel >= 1 ? '✅ 已升級最高速' : `安裝渦輪升級（🪙 ${speedCost}）`}
            </button>
          </div>
        </div>

        {/* Repaint Section */}
        <div className="mb-4 rounded-2xl border-2 border-slate-200 p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-black text-slate-900">
              🎨 車身噴漆換色（🪙 {paintCost} · 換色同時消除哨子星！）
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {PAINT_COLORS.map((c) => {
              const lockedByFaction =
                c.factionReq && (state.factionRep[c.factionReq] ?? 0) < 35;
              const isCurrent = (custom.bodyColor ?? spec.bodyColor) === c.hex;
              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={Boolean(lockedByFaction) || state.coins < paintCost}
                  onClick={() => {
                    onRepaint(selectedType, c.hex, paintCost);
                    setFeedback(
                      state.whistleStars > 0
                        ? `已噴上「${c.name}」，並成功消除全部禮貌督察哨子星！`
                        : `已幫「${spec.name}」換上全新「${c.name}」！`
                    );
                  }}
                  className={`flex items-center gap-2 rounded-xl border-2 p-2 text-left text-xs font-black transition ${
                    isCurrent
                      ? 'border-amber-500 bg-amber-50'
                      : lockedByFaction
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-60'
                        : 'border-slate-200 hover:border-blue-400'
                  }`}
                >
                  <span
                    className="h-6 w-6 shrink-0 rounded-full border-2 border-slate-900"
                    style={{ backgroundColor: c.hex }}
                  />
                  <div className="min-w-0 leading-tight">
                    <div className="truncate text-slate-900">{c.name}</div>
                    {lockedByFaction && c.factionReq && (
                      <div className="text-[10px] text-rose-600">
                        需{FACTION_INFO[c.factionReq].name}聲望35
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Horn Sound Section */}
        <div className="rounded-2xl border-2 border-slate-200 p-3.5">
          <div className="mb-2 text-sm font-black text-slate-900">📣 個性喇叭音效（開車按 H 鍵鳴笛）</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {HORN_OPTIONS.map((h) => {
              const active = custom.hornSound === h.id;
              return (
                <div
                  key={h.id}
                  className={`rounded-xl border-2 p-2.5 ${
                    active ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="text-xs font-black text-slate-900">{h.name}</div>
                  <div className="mt-0.5 text-[11px] font-bold text-slate-500">{h.desc}</div>
                  <div className="mt-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => playHorn(h.id, state.soundOn)}
                      className="rounded-lg bg-slate-200 px-2 py-1 text-[11px] font-black text-slate-800 hover:bg-slate-300"
                    >
                      🔊 試聽
                    </button>
                    <button
                      type="button"
                      disabled={active || state.coins < h.price}
                      onClick={() => {
                        onSetHorn(selectedType, h.id, h.price);
                        playHorn(h.id, state.soundOn);
                        setFeedback(`已為「${spec.name}」安裝${h.name}！`);
                      }}
                      className="flex-1 rounded-lg bg-blue-600 py-1 text-[11px] font-black text-white hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500"
                    >
                      {active ? '使用中' : h.price === 0 ? '免費切換' : `🪙 ${h.price}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
