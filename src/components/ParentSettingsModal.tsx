import { useState } from 'react';
import { playSFX } from '../engine/audioEngine';
import type { GameState } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface ParentSettingsModalProps {
  state: GameState;
  onToggleUnlockAllZones: () => void;
  onToggleUnlockAllCareers: () => void;
  onToggleDpad: () => void;
  onToggleSound: () => void;
  onResetSave: () => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function ParentSettingsModal({
  state,
  onToggleUnlockAllZones,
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
      <ModalHeader bgClass="bg-slate-800" title="⚙️ 家長設定與測試工具" onClose={onClose} />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-slate-50 space-y-3">
        {toggleRow(
          'parent-unlock-zones',
          '🗺️ 一鍵解鎖全部三個世界區域',
          '立即開啟小一、小二、小三共 24 個香港地標區域，方便溫習或測試',
          state.unlockAllZones,
          () => {
            onToggleUnlockAllZones();
            onToast(
              state.unlockAllZones ? '🔒 已恢復星星解鎖進度' : '🔓 已解鎖三個世界全部 24 個區域！'
            );
          }
        )}

        {toggleRow(
          'parent-unlock-careers',
          '💼 一鍵解鎖全部 8 種香港職業',
          '立即體驗全部職業專屬實心造型與被動技能',
          state.unlockAllCareers,
          () => {
            onToggleUnlockAllCareers();
            onToast(
              state.unlockAllCareers ? '🔒 已恢復過關解鎖條件' : '🔓 已解鎖全部 8 種香港職業！'
            );
          }
        )}

        {toggleRow(
          'parent-toggle-dpad',
          '🎮 平板／手機虛擬方向鍵',
          '於畫面左下角顯示觸控方向鍵，適合 iPad 及平板操作',
          state.showDpad,
          onToggleDpad
        )}

        {toggleRow(
          'parent-toggle-sound',
          '🔊 廣東話語音朗讀與遊戲音效',
          '開啟或靜音所有粵語朗讀及答題回饋音效',
          state.soundOn,
          onToggleSound
        )}

        <div className="bg-rose-50 border-2 border-rose-200 rounded-2xl p-3.5">
          <div className="font-black text-sm text-rose-900 mb-1">🗑️ 重設遊戲存檔</div>
          <p className="text-xs font-bold text-rose-700 mb-2.5">
            清除所有星星、金幣、銀行存款、職業、裝扮及溫習紀錄，重新開始冒險。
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
