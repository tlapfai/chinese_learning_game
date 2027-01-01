import { useState } from 'react';
import { normalizeRoomCode, type PeerConnStatus } from '../engine/multiplayerEngine';
import type { GradeLevel, MultiplayerMode, VoiceLang } from '../types/game';

interface WelcomeModalProps {
  mpMode: MultiplayerMode;
  peerStatus: PeerConnStatus;
  peerDetail: string;
  roomCode: string;
  voiceLang: VoiceLang;
  initialInviteCode?: string;
  onSelectSolo: () => void;
  onCreateHostRoom: () => void;
  onJoinRoom: (code: string, preferRelay?: boolean) => void;
  onSetVoiceLang: (lang: VoiceLang) => void;
  onStart: (grade: GradeLevel) => void;
  onEnterEuropeMode?: () => void;
}

export function WelcomeModal({
  mpMode,
  peerStatus,
  peerDetail,
  roomCode,
  voiceLang,
  initialInviteCode = '',
  onSelectSolo,
  onCreateHostRoom,
  onJoinRoom,
  onSetVoiceLang,
  onStart,
  onEnterEuropeMode,
}: WelcomeModalProps) {
  const normalizedInvite = normalizeRoomCode(initialInviteCode);
  const [selectedTab, setSelectedTab] = useState<MultiplayerMode>(
    normalizedInvite.length >= 4 ? 'guest' : mpMode
  );
  const [joinInput, setJoinInput] = useState(normalizedInvite);
  const [preferRelay, setPreferRelay] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyCode = () => {
    if (!roomCode) return;
    navigator.clipboard?.writeText(roomCode).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyInviteLink = () => {
    if (!roomCode) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(roomCode)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleClickHostTab = () => {
    const alreadyActiveHost =
      selectedTab === 'host' &&
      roomCode &&
      (peerStatus === 'creating' || peerStatus === 'waiting' || peerStatus === 'connected');
    setSelectedTab('host');
    if (!alreadyActiveHost) {
      onCreateHostRoom();
    }
  };

  const canEnterGame =
    selectedTab === 'solo' ||
    (selectedTab === 'host' && (peerStatus === 'waiting' || peerStatus === 'connected')) ||
    (selectedTab === 'guest' && peerStatus === 'connected');

  return (
    <div
      id="welcomeModal"
      className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3"
    >
      <div className="bg-white rounded-3xl border-4 border-amber-400 shadow-2xl max-w-2xl w-full overflow-hidden max-h-[94vh] flex flex-col">
        <div className="bg-gradient-to-r from-sky-600 via-amber-500 to-orange-500 text-white p-4 sm:p-5 text-center">
          <div className="text-4xl sm:text-5xl mb-1 animate-float">🏙️✈️🤝</div>
          <h1 className="text-xl sm:text-3xl font-black tracking-wide">
            中文小偵探：港澳大冒險
          </h1>
          <div className="mt-2 inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-sm rounded-2xl p-1 border border-white/30">
            <button
              id="welcome-lang-yue"
              type="button"
              onClick={() => onSetVoiceLang('yue-HK')}
              className={`rounded-xl px-3 py-1 text-xs font-black cursor-pointer transition ${
                voiceLang === 'yue-HK'
                  ? 'bg-white text-sky-900 shadow'
                  : 'text-white hover:bg-white/15'
              }`}
            >
              🇭🇰 廣東話
            </button>
            <button
              id="welcome-lang-tw"
              type="button"
              onClick={() => onSetVoiceLang('zh-TW')}
              className={`rounded-xl px-3 py-1 text-xs font-black cursor-pointer transition ${
                voiceLang === 'zh-TW'
                  ? 'bg-white text-sky-900 shadow'
                  : 'text-white hover:bg-white/15'
              }`}
            >
              🇹🇼 國語（台灣）
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto nice-scroll space-y-4">
          {onEnterEuropeMode && (
            <button
              id="btn-enter-europe-rtk11"
              type="button"
              onClick={onEnterEuropeMode}
              className="w-full btn-3d bg-gradient-to-r from-indigo-600 via-sky-600 to-emerald-500 hover:from-indigo-500 hover:to-emerald-400 text-white rounded-2xl border-2 border-amber-300 p-3.5 text-left flex items-center justify-between gap-3 cursor-pointer shadow-lg"
            >
              <div className="flex items-center gap-3">
                <span className="text-3xl sm:text-4xl">🏰</span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm sm:text-base font-black">
                      新模式：歐洲中文三國志（多人回合制）
                    </span>
                    <span className="rounded-lg bg-amber-300 text-slate-950 px-1.5 py-0.5 text-[10px] font-black">
                      NEW
                    </span>
                  </div>
                  <div className="text-[11px] font-bold text-sky-100 mt-0.5">
                    20個真實歐洲國家 × 單車兵／跑車兵／消防車隊 × 小王／小雲官員 × 支援 PeerJS 2～4人連線！
                  </div>
                </div>
              </div>
              <span className="shrink-0 rounded-xl bg-white/20 px-3 py-1.5 text-xs font-black">
                進入 →
              </span>
            </button>
          )}

          {/* 3-Mode Multiplayer Selector */}
          <div className="bg-sky-50 border-2 border-sky-300 rounded-2xl p-3.5 space-y-3">
            <div className="text-xs sm:text-sm font-black text-sky-950">
              🌐 步驟一：選擇遊玩模式（支援 P2P 直連＋自動雲端中繼雙通道）
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                id="mode-btn-solo"
                type="button"
                onClick={() => {
                  setSelectedTab('solo');
                  onSelectSolo();
                }}
                className={`rounded-xl border-2 py-2.5 px-2 text-xs sm:text-sm font-black transition cursor-pointer ${
                  selectedTab === 'solo'
                    ? 'bg-sky-600 border-sky-400 text-white shadow'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-sky-100'
                }`}
              >
                🧑 單人遊玩
              </button>
              <button
                id="mode-btn-host"
                type="button"
                onClick={handleClickHostTab}
                className={`rounded-xl border-2 py-2.5 px-2 text-xs sm:text-sm font-black transition cursor-pointer ${
                  selectedTab === 'host'
                    ? 'bg-emerald-600 border-emerald-400 text-white shadow'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-emerald-50'
                }`}
              >
                🏠 建立雙人房間（房主）
              </button>
              <button
                id="mode-btn-guest"
                type="button"
                onClick={() => setSelectedTab('guest')}
                className={`rounded-xl border-2 py-2.5 px-2 text-xs sm:text-sm font-black transition cursor-pointer ${
                  selectedTab === 'guest'
                    ? 'bg-violet-600 border-violet-400 text-white shadow'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-violet-50'
                }`}
              >
                🔗 加入雙人房間
              </button>
            </div>

            {selectedTab === 'host' && (
              <div className="bg-white border-2 border-emerald-300 rounded-xl p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-slate-500">請把房號或邀請連結傳給夥伴：</div>
                    <div
                      id="host-room-code"
                      className="text-2xl font-black tracking-widest text-emerald-700"
                    >
                      {roomCode || '產生中...'}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      id="host-copy-code-btn"
                      type="button"
                      onClick={handleCopyCode}
                      className="rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-black px-3 py-1.5 text-xs cursor-pointer"
                    >
                      {copiedCode ? '✅ 已複製房號' : '📋 複製房號'}
                    </button>
                    <button
                      id="host-copy-link-btn"
                      type="button"
                      onClick={handleCopyInviteLink}
                      className="rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-900 font-black px-3 py-1.5 text-xs cursor-pointer"
                    >
                      {copiedLink ? '✅ 已複製連結' : '🔗 複製邀請連結'}
                    </button>
                    <button
                      id="host-regen-btn"
                      type="button"
                      onClick={onCreateHostRoom}
                      className="rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-black px-3 py-1.5 text-xs cursor-pointer"
                    >
                      🔄 重建
                    </button>
                  </div>
                </div>
                <div id="host-conn-status" className="text-xs font-black text-emerald-800">
                  狀態：{peerDetail || '準備就緒'}（房主可立即先進入遊戲，夥伴隨時都能加入！）
                </div>
              </div>
            )}

            {selectedTab === 'guest' && (
              <div className="bg-white border-2 border-violet-300 rounded-xl p-3 space-y-2">
                <div className="text-xs font-bold text-slate-600">
                  輸入房主畫面上的 4～6 碼房號，連入同一個開放世界（你仍可自行選擇專屬年級難度！）：
                </div>
                <div className="flex gap-2">
                  <input
                    id="guest-room-input"
                    type="text"
                    maxLength={6}
                    value={joinInput}
                    onChange={(e) => setJoinInput(normalizeRoomCode(e.target.value))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && peerStatus !== 'connecting') {
                        onJoinRoom(joinInput, preferRelay);
                      }
                    }}
                    placeholder="輸入 4～6 碼房號 (例: HK842)"
                    className="flex-1 rounded-xl border-2 border-violet-300 px-3 py-2 text-sm font-black tracking-widest uppercase text-slate-900 focus:border-violet-600 focus:outline-none"
                  />
                  <button
                    id="guest-connect-btn"
                    type="button"
                    disabled={peerStatus === 'connecting'}
                    onClick={() => onJoinRoom(joinInput, preferRelay)}
                    className="btn-3d bg-violet-600 hover:bg-violet-500 disabled:bg-violet-300 text-white font-black px-4 py-2 rounded-xl text-xs sm:text-sm cursor-pointer disabled:cursor-wait"
                  >
                    {peerStatus === 'connecting' ? '連線中...' : '連線加入'}
                  </button>
                </div>
                <label className="flex items-center gap-2 text-[11px] font-bold text-slate-600 cursor-pointer select-none">
                  <input
                    id="guest-prefer-relay"
                    type="checkbox"
                    checked={preferRelay}
                    onChange={(e) => setPreferRelay(e.target.checked)}
                    className="rounded border-violet-400 text-violet-600 focus:ring-violet-500"
                  />
                  <span>☁️ 直接使用雲端中繼通道（跳過 P2P，最穩穿透防火牆／不同網路／瀏覽器外掛）</span>
                </label>
                {peerDetail && (
                  <div
                    id="guest-conn-status"
                    className={`text-xs font-black ${
                      peerStatus === 'connected'
                        ? 'text-emerald-700'
                        : peerStatus === 'error'
                          ? 'text-rose-600'
                          : 'text-violet-700'
                    }`}
                  >
                    狀態：{peerDetail}
                  </div>
                )}
                {peerStatus === 'error' && (
                  <div className="text-[11px] font-bold text-slate-600 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
                    💡 小提示：請確認雙方皆已重新整理到最新版本，且房主已顯示房號並保持視窗開啟；也可勾選上方「直接使用雲端中繼通道」後再按連線加入。
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="bg-amber-50 rounded-2xl p-3 text-left text-xs font-bold text-amber-950 space-y-1.5 border-2 border-amber-300">
            <div className="flex items-start gap-2">
              <span className="text-base leading-none">🚨</span>
              <span>
                真實駕駛與理財規則：所有車輛與船隻具備<strong>實體碰撞無法穿透</strong>；非警察玩家即使開車或騎單車撞到小偷也<strong>照樣會被偷錢</strong>，可購買<strong>防盜腰包</strong>或存入<strong>香港銀行（年利率 7% 每日轉白天派息，但需留意網絡攻擊／倒閉風險）</strong>！
              </span>
            </div>
          </div>

          <div>
            <div className="text-xs sm:text-sm font-black text-slate-700 mb-2 text-center">
              📚 步驟二：選擇你自己的年級難度進入遊戲{selectedTab === 'guest' && !canEnterGame ? '（請先輸入房號並連線成功）' : ''}：
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                id="btn-grade-low"
                type="button"
                disabled={!canEnterGame}
                onClick={() => onStart('low')}
                className="btn-3d bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-300 disabled:border-slate-200 text-white font-black py-3 px-3 rounded-2xl border-2 border-emerald-300 text-left cursor-pointer disabled:cursor-not-allowed"
              >
                <div className="text-lg mb-0.5">🌱 低年級</div>
                <div className="text-[11px] font-bold text-emerald-50 leading-snug">
                  常用基礎字、附動態指引箭頭、輕鬆暢遊港澳大灣區
                </div>
              </button>

              <button
                id="btn-grade-mid"
                type="button"
                disabled={!canEnterGame}
                onClick={() => onStart('mid')}
                className="btn-3d bg-sky-500 hover:bg-sky-400 disabled:bg-slate-300 disabled:border-slate-200 text-white font-black py-3 px-3 rounded-2xl border-2 border-sky-300 text-left cursor-pointer disabled:cursor-not-allowed"
              >
                <div className="text-lg mb-0.5">📘 中年級</div>
                <div className="text-[11px] font-bold text-sky-50 leading-snug">
                  生活詞彙、部首拆解與形近字巡邏，附可切換指引箭頭
                </div>
              </button>

              <button
                id="btn-grade-high"
                type="button"
                disabled={!canEnterGame}
                onClick={() => onStart('high')}
                className="btn-3d bg-violet-600 hover:bg-violet-500 disabled:bg-slate-300 disabled:border-slate-200 text-white font-black py-3 px-3 rounded-2xl border-2 border-violet-300 text-left cursor-pointer disabled:cursor-not-allowed"
              >
                <div className="text-lg mb-0.5">🎓 高年級</div>
                <div className="text-[11px] font-bold text-violet-100 leading-snug">
                  形近字、成語線索，預設關閉箭頭純靠港澳路名與招牌找路
                </div>
              </button>
            </div>
          </div>

          <div className="text-[11px] font-bold text-slate-500 text-center">
            操作：方向鍵／WASD 移動 ｜ 空白鍵 互動／上下車／同乘 ｜ V 切換3D視角 ｜ 滾輪縮放 ｜ J 副業 ｜ H 喇叭 ｜ R 電台
          </div>
        </div>
      </div>
    </div>
  );
}
