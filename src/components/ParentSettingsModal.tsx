import { useState } from 'react';
import { playSFX } from '../engine/audioEngine';
import type { GameState, GradeLevel } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface ParentSettingsModalProps {
  state: GameState;
  onChangeGrade: (grade: GradeLevel) => void;
  onToggleArrow: () => void;
  onToggleUnlockAllCareers: () => void;
  onToggleDpad: () => void;
  onToggleSound: () => void;
  onResetSave: () => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function ParentSettingsModal({
  state,
  onChangeGrade,
  onToggleArrow,
  onToggleUnlockAllCareers,
  onToggleDpad,
  onToggleSound,
  onResetSave,
  onToast,
  onClose,
}: ParentSettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const toggleRow = (
    id: string,
    title: string,
    desc: string,
    enabled: boolean,
    onClick: () => void
  ) => (
    <div className="bg-white border-2 border-slate-200 rounded-2xl p-3.5 flex items-center justify-between gap-3">
      <div>
        <div className="font-black text-sm text-slate-800">{title}</div>
        <div className="text-xs font-bold text-slate-500">{desc}</div>
      </div>
      <button
        id={id}
        type="button"
        onClick={() => {
          onClick();
          playSFX('coin', state.soundOn);
        }}
        className={`btn-3d px-4 py-1.5 rounded-xl font-black text-xs shrink-0 cursor-pointer ${
          enabled ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
        }`}
      >
        {enabled ? '已開啟' : '已關閉'}
      </button>
    </div>
  );

  return (
    <ModalFrame maxWidthClass="max-w-lg">
      <ModalHeader bgClass="bg-slate-800" title="⚙️ 年級難度與遊戲設定" onClose={onClose} />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-slate-50 space-y-3">
        {/* Grade Level Selector */}
        <div className="bg-white border-2 border-indigo-200 rounded-2xl p-3.5">
          <div className="font-black text-sm text-slate-800 mb-2">🎓 切換年級難度</div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['low', '🌱 低年級'],
                ['mid', '📘 中年級'],
                ['high', '🎓 高年級'],
              ] as const
            ).map(([g, label]) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  onChangeGrade(g);
                  playSFX('coin', state.soundOn);
                  onToast(`🎓 已切換為「${label}」難度！`);
                }}
                className={`btn-3d py-2 rounded-xl font-black text-xs cursor-pointer ${
                  state.gradeLevel === g
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-indigo-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {toggleRow(
          'parent-toggle-arrow',
          '🧭 任務動態指引箭頭',
          '關閉後將完全靠閱讀馬路路名與建築物繁體中文招牌找路（高年級挑戰模式）',
          state.showGuideArrow,
          onToggleArrow
        )}

        {toggleRow(
          'parent-unlock-careers',
          '💼 一鍵解鎖全部 8 種城市職業',
          '立即體驗全部職業專屬實心造型與被動技能',
          state.unlockAllCareers,
          () => {
            onToggleUnlockAllCareers();
            onToast(
              state.unlockAllCareers ? '🔒 已恢復過關解鎖條件' : '🔓 已解鎖全部 8 種職業！'
            );
          }
        )}

        {toggleRow(
          'parent-toggle-dpad',
          '🎮 平板／手機虛擬方向鍵',
          '於畫面左下角顯示觸控方向鍵，適合 iPad 及觸控裝置',
          state.showDpad,
          onToggleDpad
        )}

        {toggleRow(
          'parent-toggle-sound',
          '🔊 語音朗讀與遊戲音效',
          '開啟或靜音所有語音提示與遊戲音效',
          state.soundOn,
          onToggleSound
        )}

        <div className="bg-rose-50 border-2 border-rose-200 rounded-2xl p-3.5">
          <div className="font-black text-sm text-rose-900 mb-1">🗑️ 重設遊戲存檔</div>
          <p className="text-xs font-bold text-rose-700 mb-2.5">
            清除所有榮譽星、金幣、銀行存款、載具與溫習紀錄，重新開始冒險。
          </p>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="btn-3d bg-rose-600 text-white font-black px-4 py-2 rounded-xl text-xs cursor-pointer"
            >
              重設存檔
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetSave();
                  setConfirmReset(false);
                  onToast('🗑️ 已重設全部遊戲存檔！');
                  onClose();
                }}
                className="btn-3d bg-rose-700 text-white font-black px-4 py-2 rounded-xl text-xs cursor-pointer"
              >
                確定清除全部資料
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="btn-3d bg-slate-200 text-slate-700 font-black px-4 py-2 rounded-xl text-xs cursor-pointer"
              >
                取消
              </button>
            </div>
          )}
        </div>
      </div>
    </ModalFrame>
  );
}
