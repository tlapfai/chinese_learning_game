import { useState } from 'react';
import { playSFX } from '../engine/audioEngine';
import type { FestivalMode, GameState, GradeLevel, VoiceLang, WeatherKind } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface ParentSettingsModalProps {
  state: GameState;
  onChangeGrade: (grade: GradeLevel) => void;
  onSetVoiceLang: (lang: VoiceLang) => void;
  onSetFestival?: (mode: FestivalMode) => void;
  onSetEnvPreview?: (dayTime: number, weather: WeatherKind) => void;
  onSetWhistleStars?: (stars: number) => void;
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
  onSetVoiceLang,
  onSetFestival,
  onSetEnvPreview,
  onSetWhistleStars,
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
      <ModalHeader bgClass="bg-slate-800" title="⚙️ 年級難度、語言與遊戲設定" onClose={onClose} />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-slate-50 space-y-3">
        {/* Voice Language Selector: Cantonese (HK) vs Mandarin (TW) */}
        <div className="bg-white border-2 border-amber-300 rounded-2xl p-3.5">
          <div className="font-black text-sm text-slate-800 mb-2">🗣️ 隨時切換遊戲語音（廣東話／台灣國語）</div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['yue-HK', '🇭🇰 廣東話（香港）'],
                ['zh-TW', '🇹🇼 國語（台灣）'],
              ] as const
            ).map(([lang, label]) => (
              <button
                key={lang}
                id={`parent-lang-${lang}`}
                type="button"
                onClick={() => {
                  onSetVoiceLang(lang);
                  playSFX('coin', state.soundOn);
                }}
                className={`btn-3d py-2 rounded-xl font-black text-xs cursor-pointer ${
                  state.voiceLang === lang
                    ? 'bg-amber-500 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-amber-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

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

        {/* Stage B: Festival Pop-up Toggle */}
        {onSetFestival && (
          <div className="bg-white border-2 border-rose-200 rounded-2xl p-3.5">
            <div className="font-black text-sm text-slate-800 mb-1">🎉 節日快閃活動開關（預設關閉）</div>
            <div className="text-[11px] font-bold text-slate-500 mb-2">
              隨時開啟體驗派利是燈謎、中秋燈籠拼字或端午划龍舟競速！
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['none', '🚫 關閉節日'],
                  ['cny', '🧧 農曆新年'],
                  ['midautumn', '🏮 中秋節'],
                  ['dragonboat', '🐉 端午節龍舟'],
                ] as const
              ).map(([fm, label]) => (
                <button
                  key={fm}
                  type="button"
                  data-testid={`festival-btn-${fm}`}
                  onClick={() => {
                    onSetFestival(fm);
                    playSFX('magic', state.soundOn);
                    onToast(`🎉 節日主題已切換為「${label}」！`);
                  }}
                  className={`btn-3d py-2 rounded-xl font-black text-xs cursor-pointer ${
                    state.festivalMode === fm
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-rose-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Stage B: Quick Day/Night & T3 Rain Weather Preview */}
        {onSetEnvPreview && (
          <div className="bg-white border-2 border-sky-200 rounded-2xl p-3.5">
            <div className="font-black text-sm text-slate-800 mb-2">🌗 體驗晝夜光影與港式天氣</div>
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onToast('☀️ 已切換為晴朗白天！');
                  onSetEnvPreview(0.42, 'clear');
                }}
                className="btn-3d bg-sky-100 hover:bg-sky-200 text-sky-900 py-1.5 rounded-xl font-black text-[11px] cursor-pointer"
              >
                ☀️ 白天
              </button>
              <button
                type="button"
                onClick={() => {
                  onSetEnvPreview(0.66, 'clear');
                  onToast('🌇 已切換為維港黃昏！');
                }}
                className="btn-3d bg-orange-100 hover:bg-orange-200 text-orange-900 py-1.5 rounded-xl font-black text-[11px] cursor-pointer"
              >
                🌇 黃昏
              </button>
              <button
                type="button"
                onClick={() => {
                  onSetEnvPreview(0.84, 'clear');
                  onToast('🌙 已切換為霓虹夜市夜晚！');
                }}
                className="btn-3d bg-indigo-900 text-amber-200 py-1.5 rounded-xl font-black text-[11px] cursor-pointer"
              >
                🌙 夜晚
              </button>
              <button
                type="button"
                onClick={() => {
                  onSetEnvPreview(0.45, 't3_rain');
                  onToast('🌧️ 三號風球／驟雨來襲！街頭出現彩虹雨傘字卡且快遞小費雙倍！');
                }}
                className="btn-3d bg-slate-600 text-sky-100 py-1.5 rounded-xl font-black text-[11px] cursor-pointer"
              >
                🌧️ 風球
              </button>
            </div>
          </div>
        )}

        {/* GTA Multi-Star Polite Inspector Squad Preview */}
        {onSetWhistleStars && (
          <div className="bg-white border-2 border-rose-200 rounded-2xl p-3.5">
            <div className="font-black text-sm text-slate-800 mb-1">
              🚨 體驗禮貌督察海陸空追捕星級（GTA 多警車＋直升機）
            </div>
            <div className="text-[11px] font-bold text-slate-500 mb-2">
              1★ 1 警車 · 2★ 2 警車 · 3★ 2 警車+1 🚁 · 4★ 3 警車+1 🚁 · 5★ 4 警車+2 🚁
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {[0, 1, 2, 3, 4, 5].map((lvl) => (
                <button
                  key={lvl}
                  id={`parent-whistle-${lvl}`}
                  type="button"
                  onClick={() => {
                    onSetWhistleStars(lvl);
                    playSFX(lvl > 0 ? 'alarm' : 'coin', state.soundOn);
                    onToast(
                      lvl === 0
                        ? '✅ 已清除禮貌督察追捕星級！'
                        : `🚨 已啟動 ${lvl}★ 禮貌督察大追捕！${lvl >= 3 ? '（空中警用直升機出動 🚁！）' : ''}`
                    );
                  }}
                  className={`btn-3d py-1.5 rounded-xl font-black text-[11px] cursor-pointer ${
                    state.whistleStars === lvl
                      ? 'bg-rose-600 text-white'
                      : 'bg-rose-50 hover:bg-rose-100 text-rose-900'
                  }`}
                >
                  {lvl === 0 ? '0★ 清除' : `${lvl}★${lvl >= 3 ? '🚁' : '🚔'}`}
                </button>
              ))}
            </div>
          </div>
        )}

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
          '立即體驗全部職業專屬實心造型與主動技能',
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
