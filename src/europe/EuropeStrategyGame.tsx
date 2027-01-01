import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlagSvg } from '../components/FlagSvg';
import { playSFX, setVoiceLang } from '../engine/audioEngine';
import { normalizeRoomCode } from '../engine/multiplayerEngine';
import type { GradeLevel, VoiceLang } from '../types/game';
import { Europe3DRenderer } from './europe3DRenderer';
import { EuropeDuelModal } from './EuropeDuelModal';
import {
  absorbFacility,
  areAllies,
  attackTarget,
  buildFacility,
  computeCityEconomyPreview,
  createInitialEuropeState,
  DEKAD_NAMES,
  dispatchUnit,
  endFactionTurn,
  getAbsorbablePairs,
  getActiveFaction,
  getAttackTargets,
  getAvailableTactics,
  getCityAt,
  getCityBuildableHexes,
  getCityOfficers,
  getNearbyFreeOfficers,
  getReachableHexes,
  getStratagemTargets,
  getUnitAt,
  getUnitCombinedStats,
  getUnitOfficers,
  hexDistance,
  moveUnit,
  patrolCity,
  performDiplomacy,
  produceEquipment,
  recallUnitToCity,
  recruitOfficer,
  recruitTroops,
  researchTech,
  resolveDuel,
  runAiFactionTurn,
  useStratagem,
} from './europeEngine';
import {
  EUROPEAN_COUNTRIES,
  FACILITY_SPECS,
  FACTION_PRESET_COLORS,
  LAND_UNIT_TYPES,
  OFFICER_SKILLS,
  RECOMMENDED_START_COUNTRIES,
  STRATAGEMS,
  TECH_TREE,
  UNIT_SPECS,
} from './europeMapData';
import {
  EUROPE_QUICK_CHATS,
  EuropePeerClient,
  type EuropeActionCommand,
  type EuropeNetMessage,
  type EuropePeerStatus,
} from './europeMultiplayer';
import { EuropeMiniMap } from './EuropeMiniMap';
import { EuropeQuizModal, type EuropeQuizRequest } from './EuropeQuizModal';
import type {
  EuropeGameState,
  EuropePlayMode,
  EuropeUnitType,
  FacilityType,
  HexCoord,
  LobbyPlayerSlot,
  StratagemId,
} from './types';

const SAVE_KEY = 'eu_rtk11_save_v1';

type CityTab = 'build' | 'domestic' | 'equip' | 'recruit' | 'dispatch';

type InteractionMode =
  | { kind: 'idle' }
  | { kind: 'place_facility'; cityId: string; officerId: string; facilityType: FacilityType }
  | { kind: 'move_unit'; unitId: string }
  | { kind: 'attack_unit'; unitId: string; tacticId: string | null }
  | { kind: 'stratagem_unit'; unitId: string; stratagemId: StratagemId }
  | { kind: 'duel_target'; unitId: string };

interface EuropeStrategyGameProps {
  initialVoiceLang: VoiceLang;
  initialInviteCode?: string;
  onExitToMain: () => void;
}

export function EuropeStrategyGame({
  initialVoiceLang,
  initialInviteCode = '',
  onExitToMain,
}: EuropeStrategyGameProps) {
  const normalizedInvite = normalizeRoomCode(initialInviteCode);

  const [voiceLang, setLocalVoiceLang] = useState<VoiceLang>(initialVoiceLang);
  const [soundOn, setSoundOn] = useState(true);

  // Lobby state
  const [setupMode, setSetupMode] = useState<EuropePlayMode>(
    normalizedInvite.length >= 4 ? 'peer_guest' : 'solo'
  );
  const [aiCount, setAiCount] = useState(3);
  const [slots, setSlots] = useState<LobbyPlayerSlot[]>([
    {
      slot: 0,
      peerId: 'host',
      name: '小王聯盟',
      countryId: 'fr',
      gradeLevel: 'low',
      color: FACTION_PRESET_COLORS[0].color,
      ready: true,
      isHost: true,
    },
  ]);

  // PeerJS lobby state
  const peerRef = useRef<EuropePeerClient | null>(null);
  const [peerStatus, setPeerStatus] = useState<EuropePeerStatus>('idle');
  const [peerDetail, setPeerDetail] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [joinInput, setJoinInput] = useState(normalizedInvite);
  const [guestName, setGuestName] = useState('小龍聯盟');
  const [guestCountry, setGuestCountry] = useState('de');
  const [guestGrade, setGuestGrade] = useState<GradeLevel>('mid');
  const [localPeerId, setLocalPeerId] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Live Game State
  const [gameState, setGameState] = useState<EuropeGameState | null>(null);
  const gameStateRef = useRef<EuropeGameState | null>(null);
  gameStateRef.current = gameState;

  const [selectedHex, setSelectedHex] = useState<HexCoord | null>(null);
  const [interaction, setInteraction] = useState<InteractionMode>({ kind: 'idle' });
  const [cityTab, setCityTab] = useState<CityTab>('build');
  const [selectedOfficerId, setSelectedOfficerId] = useState<string>('');
  const [dispatchSubs, setDispatchSubs] = useState<string[]>([]);
  const [dispatchUnitType, setDispatchUnitType] = useState<Exclude<EuropeUnitType, 'boat'>>('bike');
  const [dispatchTroops, setDispatchTroops] = useState<number>(2500);

  // Modals & Overlays
  const [quizReq, setQuizReq] = useState<EuropeQuizRequest | null>(null);
  const [duelPair, setDuelPair] = useState<{ attUnitId: string; defUnitId: string } | null>(null);
  const [showTechModal, setShowTechModal] = useState(false);
  const [showDiplomacyModal, setShowDiplomacyModal] = useState(false);
  const [showRankingModal, setShowRankingModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [hotSeatHandoff, setHotSeatHandoff] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [chatBanner, setChatBanner] = useState<string | null>(null);

  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<Europe3DRenderer | null>(null);

  const hasSavedGame = useMemo(() => {
    try {
      return Boolean(localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 3200);
  }, []);

  const handleToggleVoice = (lang: VoiceLang) => {
    setLocalVoiceLang(lang);
    setVoiceLang(lang);
  };

  // Apply an authoritative action command on Host (or locally in Solo / Hot-Seat)
  const applyActionLocally = useCallback(
    (prev: EuropeGameState, cmd: EuropeActionCommand): EuropeGameState => {
      switch (cmd.kind) {
        case 'build':
          return buildFacility(prev, cmd.cityId, cmd.officerId, cmd.facilityType, cmd.col, cmd.row, cmd.quizCorrect);
        case 'absorb':
          return absorbFacility(prev, cmd.cityId, cmd.officerId, cmd.targetKey, cmd.sacrificeKey, cmd.quizCorrect);
        case 'patrol':
          return patrolCity(prev, cmd.cityId, cmd.officerId, cmd.quizCorrect);
        case 'recruit':
          return recruitTroops(prev, cmd.cityId, cmd.officerId, cmd.quizCorrect);
        case 'produce':
          return produceEquipment(prev, cmd.cityId, cmd.officerId, cmd.unitType, cmd.quizCorrect);
        case 'recruit_officer':
          return recruitOfficer(prev, cmd.cityId, cmd.officerId, cmd.targetOfficerId, cmd.quizCorrect);
        case 'dispatch':
          return dispatchUnit(prev, cmd.cityId, cmd.mainOfficerId, cmd.subOfficerIds, cmd.unitType, cmd.troops);
        case 'move':
          return moveUnit(prev, cmd.unitId, cmd.col, cmd.row);
        case 'recall':
          return recallUnitToCity(prev, cmd.unitId);
        case 'attack':
          return attackTarget(prev, cmd.unitId, cmd.targetCol, cmd.targetRow, cmd.tacticId, cmd.quizCorrect);
        case 'stratagem':
          return useStratagem(prev, cmd.unitId, cmd.stratagemId, cmd.targetCol, cmd.targetRow, cmd.quizCorrect);
        case 'duel':
          return resolveDuel(prev, cmd.attackerUnitId, cmd.defenderUnitId, cmd.attackerWon, cmd.quizCorrectCount);
        case 'diplomacy':
          return performDiplomacy(prev, cmd.targetFactionId, cmd.diplomacyKind, cmd.quizCorrect);
        case 'tech':
          return researchTech(prev, cmd.techId, cmd.quizCorrect);
        case 'end_turn':
          return endFactionTurn(prev);
      }
    },
    []
  );

  // Commit state + broadcast to PeerJS guests if Host + persist Solo/Hotseat auto-save
  const commitAuthoritativeState = useCallback(
    (next: EuropeGameState) => {
      setGameState(next);
      if (next.playMode === 'peer_host' && peerRef.current) {
        peerRef.current.send({ t: 'state_sync', state: next });
      }
      if (next.playMode === 'solo' || next.playMode === 'hotseat') {
        try {
          localStorage.setItem(SAVE_KEY, JSON.stringify(next));
        } catch {
          // ignore quota
        }
      }
    },
    []
  );

  // Dispatch action: if PeerJS Guest -> send to Host; else execute & sync!
  const dispatchGameAction = useCallback(
    (cmd: EuropeActionCommand) => {
      const cur = gameStateRef.current;
      if (!cur) return;

      if (cur.playMode === 'peer_guest') {
        peerRef.current?.send({
          t: 'action_req',
          clientId: peerRef.current.localPeerId,
          action: cmd,
        });
        setInteraction({ kind: 'idle' });
        return;
      }

      let next = applyActionLocally(cur, cmd);
      // If turn ended and next faction(s) are AI, process AI turns cleanly!
      if (cmd.kind === 'end_turn') {
        let guard = 0;
        while (!next.winnerFactionId && !getActiveFaction(next).isHuman && guard < 8) {
          guard += 1;
          next = runAiFactionTurn(next);
          if (!next.winnerFactionId) {
            next = endFactionTurn(next);
          }
        }
        // Hot-Seat handoff overlay between human players
        const nextFac = getActiveFaction(next);
        if (next.playMode === 'hotseat' && nextFac.isHuman && !next.winnerFactionId) {
          setHotSeatHandoff(nextFac.name);
        }
        // Center camera on next active player's first city
        const nextCity = Object.values(next.cities).find((c) => c.factionId === nextFac.id);
        if (nextCity) {
          rendererRef.current?.focusOnHex(nextCity.col, nextCity.row);
          setSelectedHex({ col: nextCity.col, row: nextCity.row });
        }
      }

      setInteraction({ kind: 'idle' });
      commitAuthoritativeState(next);
    },
    [applyActionLocally, commitAuthoritativeState]
  );

  // Keep refs to lobby state for PeerJS callbacks
  const slotsRef = useRef(slots);
  slotsRef.current = slots;
  const aiCountRef = useRef(aiCount);
  aiCountRef.current = aiCount;

  const ensurePeerClient = useCallback(() => {
    if (peerRef.current) return peerRef.current;
    const client = new EuropePeerClient({
      onStatus: (st, detail) => {
        setPeerStatus(st);
        setPeerDetail(detail);
        if (client.localPeerId) setLocalPeerId(client.localPeerId);
      },
      onGuestDisconnected: (peerId) => {
        setSlots((prev) => {
          const filtered = prev.filter((s) => s.peerId !== peerId);
          client.send({ t: 'lobby_sync', slots: filtered, aiCount: aiCountRef.current });
          return filtered;
        });
      },
      onMessage: (msg: EuropeNetMessage, fromPeerId: string) => {
        if (msg.t === 'join_req' && client.role === 'host') {
          setSlots((prev) => {
            if (prev.length >= 4 || prev.some((s) => s.peerId === msg.clientId)) return prev;
            const usedCountries = new Set(prev.map((s) => s.countryId));
            const picked = usedCountries.has(msg.countryId)
              ? RECOMMENDED_START_COUNTRIES.find((c) => !usedCountries.has(c)) ?? 'de'
              : msg.countryId;
            const idx = prev.length;
            const updated: LobbyPlayerSlot[] = [
              ...prev,
              {
                slot: idx,
                peerId: msg.clientId,
                name: msg.name || `玩家${idx + 1}`,
                countryId: picked,
                gradeLevel: msg.gradeLevel,
                color: FACTION_PRESET_COLORS[idx % FACTION_PRESET_COLORS.length].color,
                ready: true,
                isHost: false,
              },
            ];
            client.send({ t: 'lobby_sync', slots: updated, aiCount: aiCountRef.current });
            return updated;
          });
        } else if (msg.t === 'update_slot' && client.role === 'host') {
          setSlots((prev) => {
            const updated = prev.map((s) =>
              s.peerId === msg.clientId
                ? { ...s, name: msg.name, countryId: msg.countryId, gradeLevel: msg.gradeLevel }
                : s
            );
            client.send({ t: 'lobby_sync', slots: updated, aiCount: aiCountRef.current });
            return updated;
          });
        } else if (msg.t === 'lobby_sync' && client.role === 'guest') {
          setSlots(msg.slots);
          setAiCount(msg.aiCount);
        } else if (msg.t === 'state_sync' && client.role === 'guest') {
          const synced: EuropeGameState = { ...msg.state, playMode: 'peer_guest' };
          setGameState(synced);
        } else if (msg.t === 'action_req' && client.role === 'host') {
          const cur = gameStateRef.current;
          if (!cur) return;
          const active = getActiveFaction(cur);
          if (active.peerId !== fromPeerId && active.peerId !== msg.clientId) return;
          dispatchGameAction(msg.action);
        } else if (msg.t === 'chat') {
          setChatBanner(`💬 ${msg.senderName}：${msg.text}`);
          playSFX('coin', true);
          window.setTimeout(() => setChatBanner(null), 4000);
          if (client.role === 'host') {
            // Re-broadcast chat to all guests
            client.send(msg);
          }
        }
      },
    });
    peerRef.current = client;
    return client;
  }, [dispatchGameAction]);

  useEffect(() => {
    return () => {
      peerRef.current?.destroy();
      peerRef.current = null;
    };
  }, []);

  // Switch lobby modes cleanly
  const handleSelectSetupMode = (mode: EuropePlayMode) => {
    setSetupMode(mode);
    if (mode === 'solo') {
      peerRef.current?.destroy();
      peerRef.current = null;
      setPeerStatus('idle');
      setPeerDetail('');
      setSlots([
        {
          slot: 0,
          peerId: 'local_0',
          name: '小王聯盟',
          countryId: 'fr',
          gradeLevel: 'low',
          color: FACTION_PRESET_COLORS[0].color,
          ready: true,
          isHost: true,
        },
      ]);
      setAiCount(3);
    } else if (mode === 'hotseat') {
      peerRef.current?.destroy();
      peerRef.current = null;
      setPeerStatus('idle');
      setPeerDetail('');
      setSlots([
        {
          slot: 0,
          peerId: 'local_0',
          name: '玩家1（小王）',
          countryId: 'fr',
          gradeLevel: 'low',
          color: FACTION_PRESET_COLORS[0].color,
          ready: true,
          isHost: true,
        },
        {
          slot: 1,
          peerId: 'local_1',
          name: '玩家2（小龍）',
          countryId: 'de',
          gradeLevel: 'mid',
          color: FACTION_PRESET_COLORS[1].color,
          ready: true,
          isHost: false,
        },
      ]);
      setAiCount(2);
    } else if (mode === 'peer_host') {
      const client = ensurePeerClient();
      const code = client.createRoom();
      setRoomCode(code);
      setSlots([
        {
          slot: 0,
          peerId: 'host',
          name: '房主（小王）',
          countryId: 'fr',
          gradeLevel: 'low',
          color: FACTION_PRESET_COLORS[0].color,
          ready: true,
          isHost: true,
        },
      ]);
      setAiCount(2);
    }
  };

  const handleAddHotseatPlayer = () => {
    if (slots.length >= 4) return;
    const idx = slots.length;
    const used = new Set(slots.map((s) => s.countryId));
    const country = RECOMMENDED_START_COUNTRIES.find((c) => !used.has(c)) ?? 'it';
    setSlots([
      ...slots,
      {
        slot: idx,
        peerId: `local_${idx}`,
        name: `玩家${idx + 1}`,
        countryId: country,
        gradeLevel: 'mid',
        color: FACTION_PRESET_COLORS[idx % FACTION_PRESET_COLORS.length].color,
        ready: true,
        isHost: false,
      },
    ]);
  };

  const handleJoinPeerRoom = () => {
    const client = ensurePeerClient();
    client.joinRoom(joinInput, {
      name: guestName,
      countryId: guestCountry,
      gradeLevel: guestGrade,
    });
  };

  const handleStartGame = () => {
    const finalSlots = slots.map((s, idx) =>
      idx === 0 && setupMode === 'peer_host'
        ? { ...s, peerId: peerRef.current?.localPeerId || 'host' }
        : s
    );
    const initial = createInitialEuropeState({
      playMode: setupMode,
      humanSlots: finalSlots,
      aiCount,
    });
    commitAuthoritativeState(initial);
    const firstFac = getActiveFaction(initial);
    const firstCity = Object.values(initial.cities).find((c) => c.factionId === firstFac.id);
    if (firstCity) {
      setSelectedHex({ col: firstCity.col, row: firstCity.row });
    }
    playSFX('win', soundOn);
  };

  const handleResumeSaved = () => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as EuropeGameState;
      setGameState(parsed);
      const active = getActiveFaction(parsed);
      const firstCity = Object.values(parsed.cities).find((c) => c.factionId === active.id);
      if (firstCity) setSelectedHex({ col: firstCity.col, row: firstCity.row });
    } catch {
      showToast('讀取存檔失敗，請開始新局');
    }
  };

  // Determine if the local browser is allowed to act right now!
  const activeFaction = gameState ? getActiveFaction(gameState) : null;
  const isMyTurn = useMemo(() => {
    if (!gameState || !activeFaction || !activeFaction.isHuman || gameState.winnerFactionId) return false;
    if (gameState.playMode === 'solo' || gameState.playMode === 'hotseat') return true;
    if (gameState.playMode === 'peer_host') {
      return activeFaction.playerSlot === 0;
    }
    if (gameState.playMode === 'peer_guest') {
      return Boolean(localPeerId && activeFaction.peerId === localPeerId);
    }
    return false;
  }, [gameState, activeFaction, localPeerId]);

  const myGradeLevel: GradeLevel = activeFaction?.gradeLevel ?? 'low';

  // Compute highlight hex overlays for Three.js renderer
  const highlightOverlay = useMemo(() => {
    const empty = { moveHexes: [] as HexCoord[], attackHexes: [] as HexCoord[], buildHexes: [] as HexCoord[], selectedHex };
    if (!gameState || !isMyTurn) return empty;
    if (interaction.kind === 'place_facility') {
      return { ...empty, buildHexes: getCityBuildableHexes(gameState, interaction.cityId) };
    }
    if (interaction.kind === 'move_unit') {
      return { ...empty, moveHexes: getReachableHexes(gameState, interaction.unitId) };
    }
    if (interaction.kind === 'attack_unit') {
      return { ...empty, attackHexes: getAttackTargets(gameState, interaction.unitId) };
    }
    if (interaction.kind === 'stratagem_unit') {
      return {
        ...empty,
        attackHexes: getStratagemTargets(gameState, interaction.unitId, interaction.stratagemId),
      };
    }
    if (interaction.kind === 'duel_target') {
      const u = gameState.units[interaction.unitId];
      if (!u) return empty;
      const enemies = Object.values(gameState.units)
        .filter((e) => !areAllies(gameState, u.factionId, e.factionId) && hexDistance(u, e) === 1)
        .map((e) => ({ col: e.col, row: e.row }));
      return { ...empty, attackHexes: enemies };
    }
    return empty;
  }, [gameState, interaction, selectedHex, isMyTurn]);

  // Ref for hex click handler so Three.js renderer never holds stale closures
  const handleHexClickRef = useRef<(hex: HexCoord) => void>(() => {});
  handleHexClickRef.current = (hex: HexCoord) => {
    const cur = gameStateRef.current;
    if (!cur) return;

    if (isMyTurn && interaction.kind === 'place_facility') {
      const valid = getCityBuildableHexes(cur, interaction.cityId);
      if (valid.some((h) => h.col === hex.col && h.row === hex.row)) {
        const spec = FACILITY_SPECS[interaction.facilityType];
        const { cityId, officerId, facilityType } = interaction;
        setQuizReq({
          title: `🏗️ 箱庭建設：${spec.emoji}${spec.name}`,
          subtitle: '答對繁體中文題即可「事半功倍」（直接 Lv.2 或返還金幣＋P點）！',
          badgeEmoji: spec.emoji,
          gradeLevel: myGradeLevel,
          accentColor: 'linear-gradient(135deg,#059669,#10b981)',
          onComplete: (correct) => {
            setQuizReq(null);
            dispatchGameAction({ kind: 'build', cityId, officerId, facilityType, col: hex.col, row: hex.row, quizCorrect: correct });
          },
        });
        return;
      }
      setInteraction({ kind: 'idle' });
    }

    if (isMyTurn && interaction.kind === 'move_unit') {
      const reach = getReachableHexes(cur, interaction.unitId);
      if (reach.some((h) => h.col === hex.col && h.row === hex.row)) {
        playSFX('coin', soundOn);
        dispatchGameAction({ kind: 'move', unitId: interaction.unitId, col: hex.col, row: hex.row });
        setSelectedHex(hex);
        return;
      }
      setInteraction({ kind: 'idle' });
    }

    if (isMyTurn && interaction.kind === 'attack_unit') {
      const targets = getAttackTargets(cur, interaction.unitId);
      if (targets.some((h) => h.col === hex.col && h.row === hex.row)) {
        const { unitId, tacticId } = interaction;
        if (!tacticId) {
          // Normal attack — instant, no quiz!
          playSFX('bonk', soundOn);
          dispatchGameAction({
            kind: 'attack',
            unitId,
            targetCol: hex.col,
            targetRow: hex.row,
            tacticId: null,
            quizCorrect: false,
          });
          return;
        }
        // Tactic — 1 Chinese question for guaranteed Crit!
        const unit = cur.units[unitId];
        const tac = unit ? getAvailableTactics(cur, unitId).find((t) => t.id === tacticId) : null;
        setQuizReq({
          title: `⚡ 戰法必殺：${tac?.name ?? '戰法'}`,
          subtitle: '答對繁體中文題發動「會心一擊（必暴擊＋特效）」！',
          badgeEmoji: '⚡',
          gradeLevel: myGradeLevel,
          accentColor: 'linear-gradient(135deg,#ea580c,#dc2626)',
          onComplete: (correct) => {
            setQuizReq(null);
            dispatchGameAction({
              kind: 'attack',
              unitId,
              targetCol: hex.col,
              targetRow: hex.row,
              tacticId,
              quizCorrect: correct,
            });
          },
        });
        return;
      }
      setInteraction({ kind: 'idle' });
    }

    if (isMyTurn && interaction.kind === 'stratagem_unit') {
      const targets = getStratagemTargets(cur, interaction.unitId, interaction.stratagemId);
      if (targets.some((h) => h.col === hex.col && h.row === hex.row)) {
        const { unitId, stratagemId } = interaction;
        const sp = STRATAGEMS[stratagemId];
        setQuizReq({
          title: `${sp.emoji} 軍師計略：${sp.name}`,
          subtitle: '答對繁體中文題讓計略精準命中！',
          badgeEmoji: sp.emoji,
          gradeLevel: myGradeLevel,
          accentColor: 'linear-gradient(135deg,#7c3aed,#4f46e5)',
          onComplete: (correct) => {
            setQuizReq(null);
            dispatchGameAction({
              kind: 'stratagem',
              unitId,
              stratagemId,
              targetCol: hex.col,
              targetRow: hex.row,
              quizCorrect: correct,
            });
          },
        });
        return;
      }
      setInteraction({ kind: 'idle' });
    }

    if (isMyTurn && interaction.kind === 'duel_target') {
      const defUnit = getUnitAt(cur, hex.col, hex.row);
      const attUnit = cur.units[interaction.unitId];
      if (defUnit && attUnit && !areAllies(cur, attUnit.factionId, defUnit.factionId) && hexDistance(attUnit, defUnit) === 1) {
        setDuelPair({ attUnitId: attUnit.id, defUnitId: defUnit.id });
        setInteraction({ kind: 'idle' });
        return;
      }
      setInteraction({ kind: 'idle' });
    }

    // Default: select hex
    setSelectedHex(hex);
    setInteraction({ kind: 'idle' });
  };

  // Mount Three.js 3D Europe Renderer once game starts
  const hasGame = Boolean(gameState);
  useEffect(() => {
    if (!hasGame || !canvasContainerRef.current) return;
    const renderer = new Europe3DRenderer(canvasContainerRef.current, (hex) => {
      handleHexClickRef.current(hex);
    });
    rendererRef.current = renderer;

    // Focus on first active faction city
    const st = gameStateRef.current;
    if (st) {
      const fac = getActiveFaction(st);
      const city = Object.values(st.cities).find((c) => c.factionId === fac.id);
      if (city) renderer.focusOnHex(city.col, city.row);
      renderer.syncState(st, highlightOverlay);
    }

    return () => {
      renderer.dispose();
      rendererRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasGame]);

  // Sync game state + highlights to 3D renderer whenever they change
  useEffect(() => {
    if (gameState && rendererRef.current) {
      rendererRef.current.syncState(gameState, highlightOverlay);
    }
  }, [gameState, highlightOverlay]);

  // Selected entity inspection
  const selectedUnit =
    gameState && selectedHex ? getUnitAt(gameState, selectedHex.col, selectedHex.row) : null;
  const selectedCity =
    gameState && selectedHex && !selectedUnit
      ? getCityAt(gameState, selectedHex.col, selectedHex.row)
      : null;

  // Keep a valid idle officer selected when switching cities
  const cityIdleOfficers = useMemo(
    () => (gameState && selectedCity ? getCityOfficers(gameState, selectedCity.id, false) : []),
    [gameState, selectedCity]
  );

  useEffect(() => {
    if (cityIdleOfficers.length > 0 && !cityIdleOfficers.some((o) => o.id === selectedOfficerId)) {
      setSelectedOfficerId(cityIdleOfficers[0].id);
      setDispatchSubs([]);
    }
  }, [cityIdleOfficers, selectedOfficerId]);

  // Summary totals for active faction
  const factionTotals = useMemo(() => {
    if (!gameState || !activeFaction) return { cities: 0, gold: 0, food: 0, troops: 0 };
    const owned = Object.values(gameState.cities).filter((c) => c.factionId === activeFaction.id);
    return {
      cities: owned.length,
      gold: owned.reduce((s, c) => s + c.gold, 0),
      food: owned.reduce((s, c) => s + c.food, 0),
      troops:
        owned.reduce((s, c) => s + c.troops, 0) +
        Object.values(gameState.units)
          .filter((u) => u.factionId === activeFaction.id)
          .reduce((s, u) => s + u.troops, 0),
    };
  }, [gameState, activeFaction]);

  // ============================================================
  // RENDER LOBBY / SETUP SCREEN
  // ============================================================
  if (!gameState) {
    const canStartPeerHost = setupMode === 'peer_host' && (peerStatus === 'waiting' || peerStatus === 'connected');
    const canStart =
      setupMode === 'solo' || setupMode === 'hotseat' || canStartPeerHost;

    return (
      <div
        id="europe-lobby-screen"
        className="fixed inset-0 z-40 bg-gradient-to-br from-sky-900 via-indigo-900 to-slate-900 flex items-center justify-center p-3 overflow-y-auto"
      >
        <div className="bg-white rounded-3xl border-4 border-amber-400 shadow-2xl max-w-3xl w-full overflow-hidden max-h-[95vh] flex flex-col">
          {/* Header */}
          <div className="bg-gradient-to-r from-indigo-600 via-sky-600 to-emerald-500 text-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xl sm:text-2xl font-black">
                🏰 中文小偵探：歐洲中文三國志（多人回合制）
              </div>
              <div className="text-xs font-bold text-sky-100">
                20 個真實歐洲國家 × 三國志11 箱庭建設與策略 × 繁體中文學習！
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleToggleVoice(voiceLang === 'yue-HK' ? 'zh-TW' : 'yue-HK')}
                className="rounded-xl bg-white/20 hover:bg-white/30 px-2.5 py-1.5 text-xs font-black cursor-pointer"
              >
                {voiceLang === 'yue-HK' ? '🇭🇰 廣東話' : '🇹🇼 國語'}
              </button>
              <button
                id="eu-back-main-btn"
                type="button"
                onClick={onExitToMain}
                className="rounded-xl bg-slate-900/40 hover:bg-slate-900/60 px-3 py-1.5 text-xs font-black cursor-pointer"
              >
                ← 回主選單
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5 overflow-y-auto nice-scroll space-y-4">
            {/* Play Mode Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'solo', label: '🧑 單人打 AI', desc: '1人挑戰歐洲AI' },
                  { id: 'hotseat', label: '👨‍👩‍👧‍👦 同機輪流', desc: '2～4人輪流玩' },
                  { id: 'peer_host', label: '🏠 開線上房 (PeerJS)', desc: '2～4部電腦連線' },
                  { id: 'peer_guest', label: '🔗 加入線上房', desc: '輸入房號加入' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  id={`eu-mode-${tab.id}`}
                  type="button"
                  onClick={() => handleSelectSetupMode(tab.id)}
                  className={`rounded-2xl border-2 p-2.5 text-left transition cursor-pointer ${
                    setupMode === tab.id
                      ? 'bg-indigo-600 border-indigo-400 text-white shadow-md'
                      : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-indigo-50'
                  }`}
                >
                  <div className="text-xs sm:text-sm font-black">{tab.label}</div>
                  <div className={`text-[10px] font-bold ${setupMode === tab.id ? 'text-indigo-100' : 'text-slate-500'}`}>
                    {tab.desc}
                  </div>
                </button>
              ))}
            </div>

            {/* PeerJS Host Room Box */}
            {setupMode === 'peer_host' && (
              <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-emerald-900">PeerJS 線上房號（傳給最多 3 位朋友）：</div>
                    <div id="eu-host-room-code" className="text-2xl font-black tracking-widest text-emerald-700">
                      {roomCode || '產生中...'}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(roomCode).catch(() => {});
                        setCopiedCode(true);
                        setTimeout(() => setCopiedCode(false), 1600);
                      }}
                      className="rounded-xl bg-emerald-200 hover:bg-emerald-300 text-emerald-950 px-3 py-1.5 text-xs font-black cursor-pointer"
                    >
                      {copiedCode ? '✅ 已複製房號' : '📋 複製房號'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const url = `${window.location.origin}${window.location.pathname}?eu_room=${encodeURIComponent(roomCode)}`;
                        navigator.clipboard?.writeText(url).catch(() => {});
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 1800);
                      }}
                      className="rounded-xl bg-sky-200 hover:bg-sky-300 text-sky-950 px-3 py-1.5 text-xs font-black cursor-pointer"
                    >
                      {copiedLink ? '✅ 已複製邀請連結' : '🔗 複製邀請連結'}
                    </button>
                  </div>
                </div>
                <div className="text-xs font-black text-emerald-800">狀態：{peerDetail || '準備中...'}</div>
              </div>
            )}

            {/* PeerJS Guest Join Box */}
            {setupMode === 'peer_guest' && (
              <div className="bg-violet-50 border-2 border-violet-300 rounded-2xl p-3.5 space-y-3">
                <div className="text-xs font-black text-violet-900">
                  🔗 輸入房主的房號，選擇你自己的起始歐洲國家與中文年級：
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="你的勢力名稱"
                    className="rounded-xl border-2 border-violet-200 px-3 py-2 text-xs font-black text-slate-900"
                  />
                  <select
                    value={guestCountry}
                    onChange={(e) => setGuestCountry(e.target.value)}
                    className="rounded-xl border-2 border-violet-200 px-2.5 py-2 text-xs font-black text-slate-900 bg-white"
                  >
                    {EUROPEAN_COUNTRIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}（{c.capital}）
                      </option>
                    ))}
                  </select>
                  <select
                    value={guestGrade}
                    onChange={(e) => setGuestGrade(e.target.value as GradeLevel)}
                    className="rounded-xl border-2 border-violet-200 px-2.5 py-2 text-xs font-black text-slate-900 bg-white"
                  >
                    <option value="low">🌱 低年級題庫</option>
                    <option value="mid">📘 中年級題庫</option>
                    <option value="high">🎓 高年級題庫</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    id="eu-guest-room-input"
                    type="text"
                    maxLength={6}
                    value={joinInput}
                    onChange={(e) => setJoinInput(normalizeRoomCode(e.target.value))}
                    placeholder="輸入 5 碼房號"
                    className="flex-1 rounded-xl border-2 border-violet-300 px-3 py-2 text-sm font-black uppercase tracking-widest text-slate-900"
                  />
                  <button
                    id="eu-guest-join-btn"
                    type="button"
                    onClick={handleJoinPeerRoom}
                    disabled={peerStatus === 'connecting'}
                    className="btn-3d bg-violet-600 hover:bg-violet-500 text-white px-4 py-2 rounded-xl text-xs font-black cursor-pointer"
                  >
                    {peerStatus === 'connecting' ? '連線中...' : '連線加入'}
                  </button>
                </div>
                {peerDetail && (
                  <div className="text-xs font-black text-violet-800">
                    狀態：{peerDetail}
                    {peerStatus === 'connected' ? '（請等待房主按下開始遊戲！）' : ''}
                  </div>
                )}
              </div>
            )}

            {/* Player Slots Config */}
            {setupMode !== 'peer_guest' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs sm:text-sm font-black text-slate-800">
                    👥 玩家設定（每人可選不同起始歐洲國家與中文年級）
                  </span>
                  {setupMode === 'hotseat' && slots.length < 4 && (
                    <button
                      type="button"
                      onClick={handleAddHotseatPlayer}
                      className="rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-900 px-2.5 py-1 text-xs font-black cursor-pointer"
                    >
                      ➕ 新增玩家 ({slots.length}/4)
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {slots.map((s, idx) => (
                    <div
                      key={`${s.slot}-${idx}`}
                      className="flex flex-wrap items-center gap-2 bg-slate-50 border-2 border-slate-200 rounded-2xl p-2.5"
                    >
                      <span
                        className="w-6 h-6 rounded-full border-2 border-white shadow shrink-0"
                        style={{ backgroundColor: s.color }}
                      />
                      <input
                        type="text"
                        value={s.name}
                        disabled={setupMode === 'peer_host' && idx > 0}
                        onChange={(e) =>
                          setSlots((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                          )
                        }
                        className="w-32 sm:w-36 rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-black text-slate-900 bg-white"
                      />
                      <select
                        value={s.countryId}
                        disabled={setupMode === 'peer_host' && idx > 0}
                        onChange={(e) =>
                          setSlots((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, countryId: e.target.value } : x))
                          )
                        }
                        className="rounded-xl border border-slate-300 px-2 py-1.5 text-xs font-black text-slate-900 bg-white"
                      >
                        {EUROPEAN_COUNTRIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}（{c.region}）
                          </option>
                        ))}
                      </select>
                      <select
                        value={s.gradeLevel}
                        disabled={setupMode === 'peer_host' && idx > 0}
                        onChange={(e) =>
                          setSlots((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, gradeLevel: e.target.value as GradeLevel } : x
                            )
                          )
                        }
                        className="rounded-xl border border-slate-300 px-2 py-1.5 text-xs font-black text-slate-900 bg-white"
                      >
                        <option value="low">🌱 低年級</option>
                        <option value="mid">📘 中年級</option>
                        <option value="high">🎓 高年級</option>
                      </select>
                      {setupMode === 'hotseat' && idx >= 2 && (
                        <button
                          type="button"
                          onClick={() => setSlots((prev) => prev.filter((_, i) => i !== idx))}
                          className="ml-auto text-xs font-black text-rose-600 hover:underline cursor-pointer"
                        >
                          移除
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* AI Rival Count */}
                <div className="flex items-center justify-between bg-amber-50 border-2 border-amber-200 rounded-2xl px-3.5 py-2.5">
                  <span className="text-xs font-black text-amber-950">🤖 AI 電腦對手數量：</span>
                  <div className="flex gap-1.5">
                    {[0, 1, 2, 3, 4].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setAiCount(n)}
                        className={`w-8 h-8 rounded-xl text-xs font-black cursor-pointer transition ${
                          aiCount === n
                            ? 'bg-amber-500 text-white shadow'
                            : 'bg-white border border-amber-300 text-amber-900 hover:bg-amber-100'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Quick Feature Highlight */}
            <div className="bg-sky-50 border-2 border-sky-200 rounded-2xl p-3 text-[11px] font-bold text-sky-950 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              <div>🚲 簡單兵種：單車兵、貨車兵、水槍車、跑車兵、消防車隊、快艇船隊</div>
              <div>👑 簡單中文官員：小王、小雲、小龍、小風、小星、大明等 36 位</div>
              <div>🏗️ 三國志11箱庭：市場、農場、造幣廠／穀倉 +50%、吸收合併 Lv.3</div>
              <div>📚 中文答題：內政加成、戰法會心一擊、計略必中、漢字單挑（答錯鎖10秒）</div>
            </div>

            {/* Start / Resume Buttons */}
            <div className="flex flex-wrap gap-2.5 justify-center pt-1">
              {hasSavedGame && (setupMode === 'solo' || setupMode === 'hotseat') && (
                <button
                  id="eu-resume-save-btn"
                  type="button"
                  onClick={handleResumeSaved}
                  className="btn-3d bg-amber-500 hover:bg-amber-400 text-white font-black px-5 py-3 rounded-2xl text-sm cursor-pointer"
                >
                  💾 繼續上次進度
                </button>
              )}
              {setupMode !== 'peer_guest' && (
                <button
                  id="eu-start-game-btn"
                  type="button"
                  disabled={!canStart}
                  onClick={handleStartGame}
                  className="btn-3d bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 text-white font-black px-8 py-3 rounded-2xl text-base cursor-pointer disabled:cursor-not-allowed"
                >
                  🚀 開始歐洲中文三國志！
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================
  // RENDER ACTIVE 3D EUROPE STRATEGY GAME
  // ============================================================
  const isOwnCity = Boolean(selectedCity && activeFaction && selectedCity.factionId === activeFaction.id);
  const isOwnUnit = Boolean(selectedUnit && activeFaction && selectedUnit.factionId === activeFaction.id);
  const selectedCityEco = selectedCity ? computeCityEconomyPreview(gameState, selectedCity.id) : null;
  const absorbPairs = selectedCity && isOwnCity ? getAbsorbablePairs(gameState, selectedCity.id) : [];
  const nearbyFree = selectedCity && isOwnCity ? getNearbyFreeOfficers(gameState, selectedCity.id) : [];

  const handleSendQuickChat = (text: string) => {
    const sender = activeFaction?.name ?? '玩家';
    peerRef.current?.send({ t: 'chat', senderName: sender, text });
    setChatBanner(`💬 ${sender}：${text}`);
    window.setTimeout(() => setChatBanner(null), 3500);
  };

  return (
    <div id="europe-game-root" className="fixed inset-0 z-30 bg-sky-900 select-none overflow-hidden">
      {/* Fullscreen Three.js 3D Europe Canvas */}
      <div ref={canvasContainerRef} className="w-full h-full" />

      {/* TOP HUD BAR */}
      <div className="pointer-events-none fixed top-2 left-2 right-2 z-20 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Date + Active Faction + Resources */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 bg-slate-900/85 backdrop-blur-md text-white rounded-2xl border-2 border-amber-400/80 px-3 py-1.5 shadow-xl">
          <div className="bg-amber-500 text-slate-950 font-black text-xs px-2.5 py-1 rounded-xl">
            📅 {gameState.year}年 {gameState.month}月 {DEKAD_NAMES[gameState.dekadIndex]}
          </div>
          {activeFaction && (
            <div className="flex items-center gap-1.5">
              <span
                className="w-3.5 h-3.5 rounded-full border-2 border-white"
                style={{ backgroundColor: activeFaction.color }}
              />
              <span className="text-xs sm:text-sm font-black">{activeFaction.name}</span>
              <span className="text-[11px] font-black text-amber-300 bg-white/10 px-2 py-0.5 rounded-lg">
                ⚡AP {activeFaction.ap}/{activeFaction.maxAp}
              </span>
            </div>
          )}
          <div className="hidden md:flex items-center gap-2.5 text-xs font-black text-sky-100 pl-1 border-l border-white/20">
            <span>🏰 {factionTotals.cities}/20國</span>
            <span>🪙 {factionTotals.gold}</span>
            <span>🌾 {factionTotals.food}</span>
            <span>👥 {factionTotals.troops}</span>
            <span className="text-violet-300">📖 P點 {activeFaction?.techPoints ?? 0}</span>
          </div>
        </div>

        {/* Right: Utility Buttons */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <button
            id="eu-btn-tech"
            type="button"
            onClick={() => setShowTechModal(true)}
            className="rounded-xl bg-indigo-600/95 hover:bg-indigo-500 text-white px-2.5 py-1.5 text-xs font-black shadow border border-indigo-300 cursor-pointer"
          >
            📖 技巧樹
          </button>
          <button
            id="eu-btn-diplomacy"
            type="button"
            onClick={() => setShowDiplomacyModal(true)}
            className="rounded-xl bg-emerald-600/95 hover:bg-emerald-500 text-white px-2.5 py-1.5 text-xs font-black shadow border border-emerald-300 cursor-pointer"
          >
            🤝 外交
          </button>
          <button
            id="eu-btn-ranking"
            type="button"
            onClick={() => setShowRankingModal(true)}
            className="rounded-xl bg-amber-600/95 hover:bg-amber-500 text-white px-2.5 py-1.5 text-xs font-black shadow border border-amber-300 cursor-pointer"
          >
            🏆 勢力
          </button>
          <button
            id="eu-btn-help"
            type="button"
            onClick={() => setShowHelpModal(true)}
            className="rounded-xl bg-sky-600/95 hover:bg-sky-500 text-white px-2.5 py-1.5 text-xs font-black shadow border border-sky-300 cursor-pointer"
          >
            ❓ 玩法
          </button>
          <button
            type="button"
            onClick={() => handleToggleVoice(voiceLang === 'yue-HK' ? 'zh-TW' : 'yue-HK')}
            className="rounded-xl bg-slate-800/90 hover:bg-slate-700 text-white px-2.5 py-1.5 text-xs font-black border border-slate-500 cursor-pointer"
          >
            {voiceLang === 'yue-HK' ? '🇭🇰 廣東話' : '🇹🇼 國語'}
          </button>
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="rounded-xl bg-slate-800/90 hover:bg-slate-700 text-white px-2.5 py-1.5 text-xs font-black border border-slate-500 cursor-pointer"
          >
            {soundOn ? '🔊' : '🔇'}
          </button>
          <button
            id="eu-btn-exit"
            type="button"
            onClick={onExitToMain}
            className="rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white px-2.5 py-1.5 text-xs font-black border border-rose-300 cursor-pointer"
          >
            🏠 回主選單
          </button>
        </div>
      </div>

      {/* Turn / Interaction Hint Banner */}
      <div className="pointer-events-none fixed top-14 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5">
        {!isMyTurn && activeFaction && (
          <div className="bg-violet-700/95 text-white px-4 py-1.5 rounded-2xl border-2 border-violet-300 text-xs font-black shadow-lg">
            ⏳ 等待「{activeFaction.name}」行動中…
          </div>
        )}
        {interaction.kind !== 'idle' && (
          <div className="pointer-events-auto flex items-center gap-2 bg-amber-500 text-slate-950 px-4 py-1.5 rounded-2xl border-2 border-white text-xs sm:text-sm font-black shadow-xl">
            <span>
              {interaction.kind === 'place_facility'
                ? `🏗️ 請點擊地圖上「綠色格子」建造 ${FACILITY_SPECS[interaction.facilityType].emoji}${FACILITY_SPECS[interaction.facilityType].name}`
                : interaction.kind === 'move_unit'
                  ? '👣 請點擊地圖上「藍色格子」移動部隊（進大海自動變快艇船隊！）'
                  : interaction.kind === 'attack_unit'
                    ? '⚔️ 請點擊地圖上「紅色目標」發動攻擊！'
                    : interaction.kind === 'stratagem_unit'
                      ? `${STRATAGEMS[interaction.stratagemId].emoji} 請點擊地圖上「紅色目標」施放計略！`
                      : '🤺 請點擊旁邊的「紅色敵軍」發起漢字單挑！'}
            </span>
            <button
              type="button"
              onClick={() => setInteraction({ kind: 'idle' })}
              className="rounded-lg bg-slate-900 text-white px-2 py-0.5 text-[11px] cursor-pointer"
            >
              取消
            </button>
          </div>
        )}
        {toastMsg && (
          <div className="bg-slate-900/95 text-amber-300 px-4 py-1.5 rounded-2xl border border-amber-400 text-xs font-black shadow-lg">
            {toastMsg}
          </div>
        )}
        {chatBanner && (
          <div className="bg-emerald-600/95 text-white px-4 py-1.5 rounded-2xl border-2 border-white text-xs font-black shadow-lg">
            {chatBanner}
          </div>
        )}
      </div>

      {/* PeerJS Quick Chinese Chat Strip */}
      {(gameState.playMode === 'peer_host' || gameState.playMode === 'peer_guest') && (
        <div className="fixed top-14 right-2 z-20 hidden lg:flex flex-col gap-1 bg-slate-900/75 backdrop-blur-sm p-1.5 rounded-2xl border border-sky-400/50">
          <div className="text-[10px] font-black text-sky-200 px-1">💬 快捷中文對話</div>
          {EUROPE_QUICK_CHATS.map((msg) => (
            <button
              key={msg}
              type="button"
              onClick={() => handleSendQuickChat(msg)}
              className="text-left text-[11px] font-bold text-white bg-white/10 hover:bg-sky-500/70 rounded-lg px-2 py-1 cursor-pointer transition"
            >
              {msg}
            </button>
          ))}
        </div>
      )}

      {/* BOTTOM-LEFT CONTEXTUAL COMMAND PANEL */}
      <div className="fixed bottom-2 left-2 z-20 w-[340px] sm:w-[410px] max-w-[calc(100vw-1rem)] max-h-[54vh] flex flex-col">
        {selectedCity && (
          <div
            id="europe-city-panel"
            className="bg-white/95 backdrop-blur-md rounded-3xl border-4 border-amber-400 shadow-2xl overflow-hidden flex flex-col"
          >
            {/* City Header */}
            <div className="bg-gradient-to-r from-slate-800 to-slate-700 text-white px-3.5 py-2.5 flex items-center gap-3">
              <FlagSvg code={selectedCity.flagCode} className="w-14 h-9 rounded-lg border-2 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-base font-black truncate">
                    {selectedCity.name} · {selectedCity.capital}
                  </span>
                  <span className="text-[10px] font-black bg-white/15 px-1.5 py-0.5 rounded-md">
                    {selectedCity.region}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 text-[11px] font-bold text-amber-200 mt-0.5">
                  <span>🪙 {selectedCity.gold}</span>
                  <span>🌾 {selectedCity.food}</span>
                  <span>👥 {selectedCity.troops}</span>
                  <span>🚔 治安 {selectedCity.order}</span>
                  <span>🛡️ 城防 {selectedCity.defense}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedHex(null)}
                className="text-slate-300 hover:text-white font-black text-sm px-1.5 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {isOwnCity && isMyTurn ? (
              <div className="p-3 overflow-y-auto nice-scroll space-y-2.5 max-h-[38vh]">
                {/* Economy preview + Officer picker */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-bold bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5 text-amber-950">
                  <span>
                    月收 🪙+{selectedCityEco?.monthlyGold} ｜ 七月秋收 🌾+{selectedCityEco?.julyFood}
                    {(selectedCityEco?.mintBonusCount ?? 0) > 0 ? ' (造幣+50%!)' : ''}
                    {(selectedCityEco?.granaryBonusCount ?? 0) > 0 ? ' (穀倉+50%!)' : ''}
                  </span>
                </div>

                {/* Idle officer selector */}
                {cityIdleOfficers.length > 0 ? (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    <span className="text-[11px] font-black text-slate-600 shrink-0">官員：</span>
                    {cityIdleOfficers.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => setSelectedOfficerId(o.id)}
                        className={`shrink-0 rounded-xl px-2.5 py-1 text-xs font-black border-2 cursor-pointer transition ${
                          selectedOfficerId === o.id
                            ? 'bg-indigo-600 border-indigo-400 text-white'
                            : 'bg-slate-100 border-slate-200 text-slate-800 hover:bg-indigo-50'
                        }`}
                      >
                        {o.emoji}
                        {o.name} ({OFFICER_SKILLS[o.skill].name})
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs font-black text-amber-700 bg-amber-50 rounded-xl px-3 py-2">
                    💡 本城官員本旬皆已行動，可點擊其他城市、部隊，或按右下角「結束本旬回合」！
                  </div>
                )}

                {/* 5 City Action Tabs */}
                <div className="grid grid-cols-5 gap-1">
                  {(
                    [
                      { id: 'build', label: '🏗️建設' },
                      { id: 'domestic', label: '👥內政' },
                      { id: 'equip', label: '🚗載具' },
                      { id: 'recruit', label: '🔍登庸' },
                      { id: 'dispatch', label: '🚩出征' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      id={`eu-city-tab-${t.id}`}
                      type="button"
                      onClick={() => setCityTab(t.id)}
                      className={`rounded-xl py-1.5 text-[11px] font-black cursor-pointer transition ${
                        cityTab === t.id
                          ? 'bg-sky-600 text-white shadow'
                          : 'bg-slate-100 text-slate-700 hover:bg-sky-100'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {/* TAB 1: Sandbox Build + Absorption Merge */}
                {cityTab === 'build' && cityIdleOfficers.length > 0 && (
                  <div className="space-y-2">
                    {absorbPairs.length > 0 && (
                      <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-2 space-y-1.5">
                        <div className="text-[11px] font-black text-amber-900">
                          ⬆️ 吸收合併升級（三國志11特色：相鄰同類合成更高級！）
                        </div>
                        {absorbPairs.map(({ target, sacrifice }) => {
                          const sp = FACILITY_SPECS[target.type];
                          return (
                            <button
                              key={`${target.key}-${sacrifice.key}`}
                              type="button"
                              onClick={() => {
                                setQuizReq({
                                  title: `⬆️ 吸收合併：${sp.emoji}${sp.name}`,
                                  subtitle: '答對中文題直接大幅升級建築產量！',
                                  badgeEmoji: '⬆️',
                                  gradeLevel: myGradeLevel,
                                  onComplete: (correct) => {
                                    setQuizReq(null);
                                    dispatchGameAction({
                                      kind: 'absorb',
                                      cityId: selectedCity.id,
                                      officerId: selectedOfficerId,
                                      targetKey: target.key,
                                      sacrificeKey: sacrifice.key,
                                      quizCorrect: correct,
                                    });
                                  },
                                });
                              }}
                              className="w-full rounded-xl bg-amber-500 hover:bg-amber-400 text-white font-black text-xs py-1.5 px-2.5 cursor-pointer"
                            >
                              合併兩個 {sp.emoji}
                              {sp.name} → 升級至 Lv.{Math.min(3, target.level + 1)}（🪙150 / ⚡20）
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          'market',
                          'farm',
                          'mint',
                          'granary',
                          'barracks',
                          'smithy',
                          'garage',
                          'workshop',
                          'shipyard',
                          'music',
                          'drum',
                          'tower',
                        ] as FacilityType[]
                      ).map((ft) => {
                        const sp = FACILITY_SPECS[ft];
                        const canAfford =
                          selectedCity.gold >= sp.goldCost && (activeFaction?.ap ?? 0) >= sp.apCost;
                        return (
                          <button
                            key={ft}
                            type="button"
                            disabled={!canAfford}
                            onClick={() => {
                              const spots = getCityBuildableHexes(gameState, selectedCity.id);
                              if (spots.length === 0) {
                                showToast('周圍空地已滿，試試「吸收合併」騰出格子！');
                                return;
                              }
                              setInteraction({
                                kind: 'place_facility',
                                cityId: selectedCity.id,
                                officerId: selectedOfficerId,
                                facilityType: ft,
                              });
                            }}
                            className="text-left rounded-xl border-2 border-slate-200 hover:border-emerald-400 disabled:opacity-45 bg-slate-50 hover:bg-emerald-50 p-2 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <div className="flex items-center justify-between text-xs font-black text-slate-900">
                              <span>
                                {sp.emoji} {sp.name}
                              </span>
                              <span className="text-[10px] text-amber-700">🪙{sp.goldCost}</span>
                            </div>
                            <div className="text-[10px] font-bold text-slate-500 leading-tight mt-0.5">
                              {sp.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* TAB 2: Domestic Patrol & Recruit */}
                {cityTab === 'domestic' && cityIdleOfficers.length > 0 && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={selectedCity.gold < 80 || (activeFaction?.ap ?? 0) < 15}
                      onClick={() =>
                        setQuizReq({
                          title: `🚔 巡查治安：${selectedCity.name}`,
                          subtitle: '答對中文題讓治安與城防回復 +50%！',
                          badgeEmoji: '🚔',
                          gradeLevel: myGradeLevel,
                          onComplete: (correct) => {
                            setQuizReq(null);
                            dispatchGameAction({
                              kind: 'patrol',
                              cityId: selectedCity.id,
                              officerId: selectedOfficerId,
                              quizCorrect: correct,
                            });
                          },
                        })
                      }
                      className="btn-3d bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 text-white rounded-2xl p-3 text-left cursor-pointer"
                    >
                      <div className="text-sm font-black">🚔 巡查治安</div>
                      <div className="text-[11px] font-bold text-emerald-100 mt-0.5">
                        🪙80 ｜ ⚡AP15 ｜ 升治安＋修城防
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={selectedCity.gold < 220 || (activeFaction?.ap ?? 0) < 20}
                      onClick={() =>
                        setQuizReq({
                          title: `👥 招募隊員：${selectedCity.name}`,
                          subtitle: '答對中文題招募人數 +45% 且治安少降！',
                          badgeEmoji: '👥',
                          gradeLevel: myGradeLevel,
                          onComplete: (correct) => {
                            setQuizReq(null);
                            dispatchGameAction({
                              kind: 'recruit',
                              cityId: selectedCity.id,
                              officerId: selectedOfficerId,
                              quizCorrect: correct,
                            });
                          },
                        })
                      }
                      className="btn-3d bg-sky-600 hover:bg-sky-500 disabled:bg-slate-300 text-white rounded-2xl p-3 text-left cursor-pointer"
                    >
                      <div className="text-sm font-black">👥 招募隊員</div>
                      <div className="text-[11px] font-bold text-sky-100 mt-0.5">
                        🪙220 ｜ ⚡AP20 ｜ 擴充團隊兵力
                      </div>
                    </button>
                  </div>
                )}

                {/* TAB 3: Produce Simple Cute Vehicle Equipment */}
                {cityTab === 'equip' && cityIdleOfficers.length > 0 && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {(Object.keys(UNIT_SPECS) as EuropeUnitType[]).map((ut) => {
                      const sp = UNIT_SPECS[ut];
                      const canAfford =
                        selectedCity.gold >= sp.equipCostGold && (activeFaction?.ap ?? 0) >= 20;
                      return (
                        <button
                          key={ut}
                          type="button"
                          disabled={!canAfford}
                          onClick={() =>
                            setQuizReq({
                              title: `🔧 製造載具：${sp.emoji}${sp.name}`,
                              subtitle: '答對中文題產量 +45%＋贈送 P 點！',
                              badgeEmoji: sp.emoji,
                              gradeLevel: myGradeLevel,
                              onComplete: (correct) => {
                                setQuizReq(null);
                                dispatchGameAction({
                                  kind: 'produce',
                                  cityId: selectedCity.id,
                                  officerId: selectedOfficerId,
                                  unitType: ut,
                                  quizCorrect: correct,
                                });
                              },
                            })
                          }
                          className="text-left rounded-xl border-2 border-slate-200 hover:border-sky-400 disabled:opacity-45 bg-slate-50 p-2 cursor-pointer"
                        >
                          <div className="flex items-center justify-between text-xs font-black text-slate-900">
                            <span>
                              {sp.emoji} {sp.name}
                            </span>
                            <span className="text-[10px] text-amber-700">🪙{sp.equipCostGold}</span>
                          </div>
                          <div className="text-[10px] font-bold text-sky-700">
                            庫存：{selectedCity.equip[ut]} 輛
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* TAB 4: Search & Recruit Simple-Chinese-Name Officers */}
                {cityTab === 'recruit' && cityIdleOfficers.length > 0 && (
                  <div className="space-y-1.5">
                    {nearbyFree.length === 0 ? (
                      <div className="text-xs font-bold text-slate-500 text-center py-3">
                        附近暫時沒有在野官員，去佔領更多歐洲國家發掘新人才吧！
                      </div>
                    ) : (
                      nearbyFree.map((freeOff) => (
                        <div
                          key={freeOff.id}
                          className="flex items-center justify-between gap-2 bg-violet-50 border border-violet-200 rounded-xl px-2.5 py-2"
                        >
                          <div>
                            <div className="text-xs font-black text-violet-950">
                              {freeOff.emoji} {freeOff.name}{' '}
                              <span className="text-[10px] bg-violet-200 px-1.5 py-0.5 rounded">
                                {OFFICER_SKILLS[freeOff.skill].badge}
                                {OFFICER_SKILLS[freeOff.skill].name}
                              </span>
                            </div>
                            <div className="text-[10px] font-bold text-slate-600">
                              統{freeOff.ldr} 武{freeOff.war} 智{freeOff.int} 政{freeOff.pol} 魅{freeOff.chr}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={selectedCity.gold < 120 || (activeFaction?.ap ?? 0) < 20}
                            onClick={() =>
                              setQuizReq({
                                title: `🤝 邀請官員：${freeOff.emoji}${freeOff.name}`,
                                subtitle: `答對繁體中文題即可說服「${freeOff.name}」加入團隊！`,
                                badgeEmoji: freeOff.emoji,
                                gradeLevel: myGradeLevel,
                                accentColor: 'linear-gradient(135deg,#7c3aed,#ec4899)',
                                onComplete: (correct) => {
                                  setQuizReq(null);
                                  dispatchGameAction({
                                    kind: 'recruit_officer',
                                    cityId: selectedCity.id,
                                    officerId: selectedOfficerId,
                                    targetOfficerId: freeOff.id,
                                    quizCorrect: correct,
                                  });
                                },
                              })
                            }
                            className="rounded-xl bg-violet-600 hover:bg-violet-500 disabled:bg-slate-300 text-white px-3 py-1.5 text-xs font-black cursor-pointer"
                          >
                            邀請 (🪙120)
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* TAB 5: Dispatch Field Unit (1 Main + up to 2 Sub-officers!) */}
                {cityTab === 'dispatch' && cityIdleOfficers.length > 0 && (
                  <div className="space-y-2">
                    {/* Choose Simple Unit Type */}
                    <div className="grid grid-cols-5 gap-1">
                      {LAND_UNIT_TYPES.map((ut) => {
                        const sp = UNIT_SPECS[ut];
                        return (
                          <button
                            key={ut}
                            type="button"
                            onClick={() => setDispatchUnitType(ut)}
                            className={`rounded-xl py-1.5 px-1 text-center border-2 cursor-pointer ${
                              dispatchUnitType === ut
                                ? 'bg-orange-500 border-orange-300 text-white'
                                : 'bg-slate-50 border-slate-200 text-slate-800'
                            }`}
                          >
                            <div className="text-base leading-none">{sp.emoji}</div>
                            <div className="text-[10px] font-black mt-0.5">{sp.name}</div>
                            <div className="text-[9px] opacity-80">{selectedCity.equip[ut]}</div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Optional Sub-officers (stack up to 3 skills!) */}
                    {cityIdleOfficers.length > 1 && (
                      <div className="flex flex-wrap items-center gap-1 text-[11px]">
                        <span className="font-black text-slate-600">副將(特技疊加)：</span>
                        {cityIdleOfficers
                          .filter((o) => o.id !== selectedOfficerId)
                          .map((sub) => {
                            const picked = dispatchSubs.includes(sub.id);
                            return (
                              <button
                                key={sub.id}
                                type="button"
                                onClick={() =>
                                  setDispatchSubs((prev) =>
                                    picked
                                      ? prev.filter((id) => id !== sub.id)
                                      : prev.length < 2
                                        ? [...prev, sub.id]
                                        : prev
                                  )
                                }
                                className={`rounded-lg px-2 py-0.5 font-black border cursor-pointer ${
                                  picked
                                    ? 'bg-emerald-600 text-white border-emerald-400'
                                    : 'bg-white text-slate-700 border-slate-300'
                                }`}
                              >
                                {picked ? '✓ ' : '+'}
                                {sub.name}({OFFICER_SKILLS[sub.skill].name})
                              </button>
                            );
                          })}
                      </div>
                    )}

                    {/* Troop slider */}
                    <div className="flex items-center gap-2 text-xs font-black text-slate-700">
                      <span>兵力：{Math.min(dispatchTroops, selectedCity.troops, selectedCity.equip[dispatchUnitType])}</span>
                      <input
                        type="range"
                        min={500}
                        max={Math.max(500, Math.min(6000, selectedCity.troops, selectedCity.equip[dispatchUnitType]))}
                        step={250}
                        value={Math.min(dispatchTroops, selectedCity.troops, selectedCity.equip[dispatchUnitType])}
                        onChange={(e) => setDispatchTroops(Number(e.target.value))}
                        className="flex-1"
                      />
                    </div>

                    <button
                      id="eu-dispatch-confirm-btn"
                      type="button"
                      disabled={
                        (activeFaction?.ap ?? 0) < 20 ||
                        Math.min(selectedCity.troops, selectedCity.equip[dispatchUnitType]) < 500
                      }
                      onClick={() => {
                        playSFX('magic', soundOn);
                        dispatchGameAction({
                          kind: 'dispatch',
                          cityId: selectedCity.id,
                          mainOfficerId: selectedOfficerId,
                          subOfficerIds: dispatchSubs,
                          unitType: dispatchUnitType,
                          troops: Math.min(
                            dispatchTroops,
                            selectedCity.troops,
                            selectedCity.equip[dispatchUnitType]
                          ),
                        });
                      }}
                      className="w-full btn-3d bg-orange-600 hover:bg-orange-500 disabled:bg-slate-300 text-white font-black py-2 rounded-2xl text-sm cursor-pointer"
                    >
                      🚩 編成「{UNIT_SPECS[dispatchUnitType].emoji}
                      {UNIT_SPECS[dispatchUnitType].name}」出征！(⚡AP20)
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3 text-xs font-bold text-slate-700 space-y-1.5">
                <div>
                  歸屬勢力：
                  <span className="font-black text-slate-900">
                    {selectedCity.factionId
                      ? gameState.factions.find((f) => f.id === selectedCity.factionId)?.name ?? '其他勢力'
                      : '中立歐洲國家（可派部隊前來邀請加入聯盟！）'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  💡 派出你的「跑車兵／單車兵／消防車隊」開到這座國家旁邊，就能發動友好攻城邀請它加入！
                </div>
              </div>
            )}
          </div>
        )}

        {/* SELECTED FIELD UNIT PANEL */}
        {selectedUnit && (
          <div
            id="europe-unit-panel"
            className="bg-white/95 backdrop-blur-md rounded-3xl border-4 border-sky-400 shadow-2xl overflow-hidden"
          >
            {(() => {
              const spec = UNIT_SPECS[selectedUnit.unitType];
              const offs = getUnitOfficers(gameState, selectedUnit);
              const combined = getUnitCombinedStats(gameState, selectedUnit);
              const tactics = getAvailableTactics(gameState, selectedUnit.id);
              const canDuel = Object.values(gameState.units).some(
                (e) => !areAllies(gameState, selectedUnit.factionId, e.factionId) && hexDistance(selectedUnit, e) === 1
              );

              return (
                <>
                  <div className="bg-gradient-to-r from-sky-700 to-indigo-700 text-white px-3.5 py-2.5 flex items-center justify-between">
                    <div>
                      <div className="text-sm sm:text-base font-black">
                        {spec.emoji} {spec.name} · {offs.map((o) => o.name).join('＋')}
                      </div>
                      <div className="text-[11px] font-bold text-sky-100 flex flex-wrap gap-2 mt-0.5">
                        <span>👥 {selectedUnit.troops}</span>
                        <span>⚡氣力 {selectedUnit.will}</span>
                        <span>🌾糧 {selectedUnit.food}</span>
                        <span>適性 {combined.aptitude}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedHex(null)}
                      className="text-sky-200 hover:text-white font-black cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="p-3 space-y-2.5">
                    {/* Stacked Skills (1 Main + 2 Sub!) */}
                    <div className="flex flex-wrap gap-1">
                      {offs.map((o) => (
                        <span
                          key={o.id}
                          className="text-[10px] font-black bg-indigo-100 text-indigo-900 px-2 py-0.5 rounded-lg"
                        >
                          {o.emoji}
                          {o.name}：{OFFICER_SKILLS[o.skill].badge}
                          {OFFICER_SKILLS[o.skill].name}
                        </span>
                      ))}
                    </div>

                    {isOwnUnit && isMyTurn ? (
                      selectedUnit.confusedTurns > 0 ? (
                        <div className="text-xs font-black text-purple-800 bg-purple-100 rounded-xl p-2.5">
                          💫 本部隊正處於混亂狀態（剩餘 {selectedUnit.confusedTurns} 回合），下回合就能恢復！
                        </div>
                      ) : selectedUnit.acted ? (
                        <div className="text-xs font-black text-slate-600 bg-slate-100 rounded-xl p-2.5">
                          ✓ 本部隊本旬已完成行動。
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="grid grid-cols-3 gap-1.5">
                            <button
                              id="eu-unit-move-btn"
                              type="button"
                              disabled={selectedUnit.movedThisTurn}
                              onClick={() => setInteraction({ kind: 'move_unit', unitId: selectedUnit.id })}
                              className="btn-3d bg-sky-600 hover:bg-sky-500 disabled:bg-slate-300 text-white rounded-xl py-2 text-xs font-black cursor-pointer"
                            >
                              👣 移動
                            </button>
                            <button
                              id="eu-unit-attack-btn"
                              type="button"
                              onClick={() => {
                                const tg = getAttackTargets(gameState, selectedUnit.id);
                                if (tg.length === 0) {
                                  showToast('攻擊範圍內沒有敵軍或目標城市，請先移動靠近！');
                                  return;
                                }
                                setInteraction({ kind: 'attack_unit', unitId: selectedUnit.id, tacticId: null });
                              }}
                              className="btn-3d bg-rose-600 hover:bg-rose-500 text-white rounded-xl py-2 text-xs font-black cursor-pointer"
                            >
                              ⚔️ 普攻
                            </button>
                            <button
                              type="button"
                              disabled={!canDuel}
                              onClick={() => setInteraction({ kind: 'duel_target', unitId: selectedUnit.id })}
                              className="btn-3d bg-orange-500 hover:bg-orange-400 disabled:bg-slate-300 text-white rounded-xl py-2 text-xs font-black cursor-pointer"
                            >
                              🤺 單挑
                            </button>
                          </div>

                          {/* Tactics (1 Chinese Quiz = Crit!) */}
                          {tactics.length > 0 && (
                            <div className="space-y-1">
                              <div className="text-[10px] font-black text-amber-800">
                                ⚡ 戰法必殺（答對 1 題中文必發動會心一擊！）
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {tactics.map((t) => (
                                  <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => {
                                      const tg = getAttackTargets(gameState, selectedUnit.id);
                                      if (tg.length === 0) {
                                        showToast('攻擊範圍內沒有目標，請先移動靠近！');
                                        return;
                                      }
                                      setInteraction({
                                        kind: 'attack_unit',
                                        unitId: selectedUnit.id,
                                        tacticId: t.id,
                                      });
                                    }}
                                    className="rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-400 text-amber-950 px-2.5 py-1 text-[11px] font-black cursor-pointer"
                                  >
                                    ⚡{t.name} (氣{t.willCost})
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Stratagems (1 Chinese Quiz) */}
                          <div className="space-y-1">
                            <div className="text-[10px] font-black text-violet-800">
                              🔥 智力計略（答對中文題精準命中！）
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {(Object.keys(STRATAGEMS) as StratagemId[]).map((sid) => {
                                const sp = STRATAGEMS[sid];
                                return (
                                  <button
                                    key={sid}
                                    type="button"
                                    onClick={() => {
                                      const tg = getStratagemTargets(gameState, selectedUnit.id, sid);
                                      if (tg.length === 0) {
                                        showToast(
                                          sid === 'ambush'
                                            ? '森林伏兵需要站在森林裡且敵軍在 2 格內！'
                                            : '範圍內沒有合適的計略目標或氣力不足！'
                                        );
                                        return;
                                      }
                                      setInteraction({
                                        kind: 'stratagem_unit',
                                        unitId: selectedUnit.id,
                                        stratagemId: sid,
                                      });
                                    }}
                                    className="rounded-xl bg-violet-100 hover:bg-violet-200 border border-violet-300 text-violet-950 px-2 py-1 text-[11px] font-black cursor-pointer"
                                  >
                                    {sp.emoji}
                                    {sp.name}
                                  </button>
                                );
                              })}
                              <button
                                type="button"
                                onClick={() => dispatchGameAction({ kind: 'recall', unitId: selectedUnit.id })}
                                className="ml-auto rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 px-2 py-1 text-[11px] font-black cursor-pointer"
                              >
                                🏠 回城
                              </button>
                            </div>
                          </div>
                        </div>
                      )
                    ) : (
                      <div className="text-xs font-bold text-slate-600">{spec.roleDesc}</div>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>

      {/* BOTTOM-RIGHT MINIMAP, LOGS, ZOOM & END TURN */}
      <div className="fixed bottom-2 right-2 z-20 flex flex-col items-end gap-2">
        {/* Recent Turn Log */}
        <div className="hidden sm:block w-[230px] bg-slate-900/80 backdrop-blur-md text-white rounded-2xl border border-slate-600/70 p-2 space-y-1 max-h-24 overflow-y-auto nice-scroll text-[10px] font-bold">
          {gameState.logs.slice(0, 4).map((l) => (
            <div
              key={l.id}
              className={
                l.tone === 'good'
                  ? 'text-emerald-300'
                  : l.tone === 'battle'
                    ? 'text-amber-300'
                    : l.tone === 'warn'
                      ? 'text-rose-300'
                      : 'text-sky-200'
              }
            >
              {l.text}
            </div>
          ))}
        </div>

        <div className="flex items-end gap-2">
          {/* Camera Zoom Controls */}
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => rendererRef.current?.zoomBy(-8)}
              className="w-9 h-9 rounded-xl bg-slate-900/85 hover:bg-slate-800 text-white font-black text-base border border-sky-400/60 cursor-pointer"
            >
              ➕
            </button>
            <button
              type="button"
              onClick={() => rendererRef.current?.zoomBy(8)}
              className="w-9 h-9 rounded-xl bg-slate-900/85 hover:bg-slate-800 text-white font-black text-base border border-sky-400/60 cursor-pointer"
            >
              ➖
            </button>
          </div>

          <EuropeMiniMap
            state={gameState}
            selectedHex={selectedHex}
            onJumpToHex={(c, r) => rendererRef.current?.focusOnHex(c, r)}
          />
        </div>

        <button
          id="eu-end-turn-btn"
          type="button"
          disabled={!isMyTurn}
          onClick={() => {
            playSFX('coin', soundOn);
            dispatchGameAction({ kind: 'end_turn' });
          }}
          className="btn-3d bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:from-slate-500 disabled:to-slate-600 text-white font-black px-5 py-3 rounded-2xl border-2 border-amber-200 text-sm shadow-2xl cursor-pointer disabled:cursor-not-allowed"
        >
          ⏭️ 結束本旬回合
        </button>
      </div>

      {/* CHINESE QUIZ MODAL (10s Wrong-Answer Lock) */}
      {quizReq && <EuropeQuizModal request={quizReq} soundOn={soundOn} />}

      {/* 1v1 CHINESE DUEL MODAL */}
      {duelPair && gameState.units[duelPair.attUnitId] && gameState.units[duelPair.defUnitId] && (
        <EuropeDuelModal
          attackerOfficer={gameState.officers[gameState.units[duelPair.attUnitId].mainOfficerId]}
          defenderOfficer={gameState.officers[gameState.units[duelPair.defUnitId].mainOfficerId]}
          gradeLevel={myGradeLevel}
          soundOn={soundOn}
          onFinish={(won, correctCount) => {
            const pair = duelPair;
            setDuelPair(null);
            dispatchGameAction({
              kind: 'duel',
              attackerUnitId: pair.attUnitId,
              defenderUnitId: pair.defUnitId,
              attackerWon: won,
              quizCorrectCount: correctCount,
            });
          }}
        />
      )}

      {/* TECH TREE MODAL */}
      {showTechModal && activeFaction && (
        <div className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="bg-white rounded-3xl border-4 border-indigo-400 shadow-2xl max-w-2xl w-full overflow-hidden max-h-[88vh] flex flex-col">
            <div className="bg-indigo-600 text-white p-4 flex items-center justify-between">
              <div>
                <div className="text-lg font-black">📖 中文技巧樹研發（目前 P點：{activeFaction.techPoints}）</div>
                <div className="text-xs font-bold text-indigo-100">答對中文驗收題即可永久強化全勢力！</div>
              </div>
              <button
                type="button"
                onClick={() => setShowTechModal(false)}
                className="rounded-xl bg-white/20 px-3 py-1 text-sm font-black cursor-pointer"
              >
                關閉
              </button>
            </div>
            <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TECH_TREE.map((tech) => {
                const done = activeFaction.researchedTechs.includes(tech.id);
                const canAfford =
                  !done &&
                  isMyTurn &&
                  activeFaction.techPoints >= tech.pCost &&
                  activeFaction.ap >= 20 &&
                  Object.values(gameState.cities).some(
                    (c) => c.factionId === activeFaction.id && c.gold >= tech.goldCost
                  );
                return (
                  <div
                    key={tech.id}
                    className={`rounded-2xl border-2 p-3 flex flex-col justify-between gap-2 ${
                      done ? 'bg-emerald-50 border-emerald-400' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black text-slate-900">
                          {tech.emoji} {tech.name}
                        </span>
                        <span className="text-[10px] font-black bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-lg">
                          {tech.branch}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-600 mt-1">{tech.desc}</div>
                    </div>
                    {done ? (
                      <div className="text-xs font-black text-emerald-700">✅ 已研發完成</div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          setShowTechModal(false);
                          setQuizReq({
                            title: `📖 技巧驗收：${tech.emoji}${tech.name}`,
                            subtitle: '答對 1 題繁體中文即可永久習得此技巧！',
                            badgeEmoji: tech.emoji,
                            gradeLevel: myGradeLevel,
                            onComplete: (correct) => {
                              setQuizReq(null);
                              dispatchGameAction({ kind: 'tech', techId: tech.id, quizCorrect: correct });
                            },
                          });
                        }}
                        className="rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-300 text-white py-1.5 text-xs font-black cursor-pointer"
                      >
                        研發（📖{tech.pCost}P ＋ 🪙{tech.goldCost}）
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* DIPLOMACY MODAL */}
      {showDiplomacyModal && activeFaction && (
        <div className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="bg-white rounded-3xl border-4 border-emerald-400 shadow-2xl max-w-xl w-full overflow-hidden">
            <div className="bg-emerald-600 text-white p-4 flex items-center justify-between">
              <div className="text-lg font-black">🤝 歐洲外交與和平勸降</div>
              <button
                type="button"
                onClick={() => setShowDiplomacyModal(false)}
                className="rounded-xl bg-white/20 px-3 py-1 text-sm font-black cursor-pointer"
              >
                關閉
              </button>
            </div>
            <div className="p-4 space-y-2.5 max-h-[70vh] overflow-y-auto">
              {gameState.factions
                .filter((f) => f.id !== activeFaction.id && !f.defeated)
                .map((other) => {
                  const otherCities = Object.values(gameState.cities).filter((c) => c.factionId === other.id).length;
                  const allyTurns = activeFaction.allies[other.id] ?? 0;
                  return (
                    <div
                      key={other.id}
                      className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border-2 border-slate-200 rounded-2xl p-3"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded-full" style={{ backgroundColor: other.color }} />
                        <div>
                          <div className="text-sm font-black text-slate-900">{other.name}</div>
                          <div className="text-[11px] font-bold text-slate-500">
                            擁有 {otherCities} 國 {allyTurns > 0 ? `｜ 🤝 同盟剩 ${allyTurns} 旬` : ''}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          disabled={!isMyTurn || allyTurns > 0}
                          onClick={() => {
                            setShowDiplomacyModal(false);
                            setQuizReq({
                              title: `🤝 同盟談判：${other.name}`,
                              subtitle: '答對中文題即可締結 12 旬友好同盟（🪙300）！',
                              badgeEmoji: '🤝',
                              gradeLevel: myGradeLevel,
                              onComplete: (correct) => {
                                setQuizReq(null);
                                dispatchGameAction({
                                  kind: 'diplomacy',
                                  targetFactionId: other.id,
                                  diplomacyKind: 'ally',
                                  quizCorrect: correct,
                                });
                              },
                            });
                          }}
                          className="rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 text-white px-3 py-1.5 text-xs font-black cursor-pointer"
                        >
                          🤝 結盟
                        </button>
                        <button
                          type="button"
                          disabled={!isMyTurn || otherCities > 1 || factionTotals.cities < 3}
                          onClick={() => {
                            setShowDiplomacyModal(false);
                            setQuizReq({
                              title: `🕊️ 和平勸降：${other.name}`,
                              subtitle: '答對中文題即可邀請對方和平併入我方聯盟！',
                              badgeEmoji: '🕊️',
                              gradeLevel: myGradeLevel,
                              onComplete: (correct) => {
                                setQuizReq(null);
                                dispatchGameAction({
                                  kind: 'diplomacy',
                                  targetFactionId: other.id,
                                  diplomacyKind: 'surrender',
                                  quizCorrect: correct,
                                });
                              },
                            });
                          }}
                          className="rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-300 text-white px-3 py-1.5 text-xs font-black cursor-pointer"
                        >
                          🕊️ 勸降
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* RANKING MODAL */}
      {showRankingModal && (
        <div className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="bg-white rounded-3xl border-4 border-amber-400 shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="bg-amber-500 text-white p-4 flex items-center justify-between">
              <div className="text-lg font-black">🏆 歐洲 20 國勢力排行榜</div>
              <button
                type="button"
                onClick={() => setShowRankingModal(false)}
                className="rounded-xl bg-white/20 px-3 py-1 text-sm font-black cursor-pointer"
              >
                關閉
              </button>
            </div>
            <div className="p-4 space-y-2">
              {gameState.factions.map((fac) => {
                const cCount = Object.values(gameState.cities).filter((c) => c.factionId === fac.id).length;
                const oCount = Object.values(gameState.officers).filter((o) => o.factionId === fac.id).length;
                return (
                  <div
                    key={fac.id}
                    className={`flex items-center justify-between rounded-2xl border-2 px-3 py-2.5 ${
                      fac.defeated ? 'opacity-45 bg-slate-100 border-slate-200' : 'bg-amber-50 border-amber-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full" style={{ backgroundColor: fac.color }} />
                      <span className="text-sm font-black text-slate-900">{fac.name}</span>
                    </div>
                    <div className="text-xs font-black text-slate-700 flex gap-3">
                      <span>🏰 {cCount} 國</span>
                      <span>👑 {oCount} 官員</span>
                      <span>📚 答對 {fac.quizzesCorrect} 題</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* HELP MODAL */}
      {showHelpModal && (
        <div className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="bg-white rounded-3xl border-4 border-sky-400 shadow-2xl max-w-xl w-full overflow-hidden">
            <div className="bg-sky-600 text-white p-4 flex items-center justify-between">
              <div className="text-lg font-black">❓ 歐洲中文三國志 — 快速上手指南</div>
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                className="rounded-xl bg-white/20 px-3 py-1 text-sm font-black cursor-pointer"
              >
                明白！
              </button>
            </div>
            <div className="p-4 space-y-2.5 text-xs sm:text-sm font-bold text-slate-700">
              <div>🗺️ <strong>操作鏡頭</strong>：拖曳滑鼠或按 WASD／方向鍵移動地圖，滑鼠滾輪縮放，點擊右下角小地圖快速跳轉。</div>
              <div>🏗️ <strong>箱庭內政</strong>：點擊你的歐洲國家 → 選「🏗️建設」，在周邊綠格蓋市場／農場；蓋「造幣廠／穀倉」讓旁邊產量 +50%，兩個相鄰同類設施可「吸收合併」升級！</div>
              <div>🚲 <strong>兵種相剋</strong>：<strong>單車兵</strong> 剋 <strong>跑車兵</strong> 剋 <strong>貨車兵</strong> 剋 <strong>單車兵</strong>；<strong>水槍車</strong> 遠程 2 格不吃反擊；<strong>消防車隊</strong> 攻城雙倍；開進大海自動切換成 <strong>快艇船隊</strong>！</div>
              <div>📚 <strong>繁體中文學習</strong>：普通移動與普攻超順暢；建設加成、戰法會心一擊、智力計略、登庸官員與漢字單挑時答對中文題即可爆發超級威力（答錯鎖定 10 秒請仔細看題）！</div>
            </div>
          </div>
        </div>
      )}

      {/* HOT-SEAT TURN HANDOFF OVERLAY */}
      {hotSeatHandoff && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border-4 border-amber-400 shadow-2xl p-6 max-w-md w-full text-center space-y-4">
            <div className="text-5xl">🔄</div>
            <div className="text-xl font-black text-slate-900">請交給下一位玩家！</div>
            <div className="text-lg font-black text-indigo-700">輪到「{hotSeatHandoff}」行動</div>
            <button
              type="button"
              onClick={() => setHotSeatHandoff(null)}
              className="btn-3d bg-emerald-600 hover:bg-emerald-500 text-white font-black px-8 py-3 rounded-2xl text-base cursor-pointer"
            >
              ✅ 我準備好了！
            </button>
          </div>
        </div>
      )}

      {/* VICTORY MODAL */}
      {gameState.winnerFactionId && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border-4 border-amber-400 shadow-2xl p-6 max-w-md w-full text-center space-y-4">
            <div className="text-6xl">🏆🎉🇪🇺</div>
            <div className="text-2xl font-black text-amber-600">統一歐洲中文文化大聯盟！</div>
            <div className="text-lg font-black text-slate-900">
              冠軍：{gameState.factions.find((f) => f.id === gameState.winnerFactionId)?.name}
            </div>
            <div className="text-xs font-bold text-slate-600">
              歷時 {gameState.turnNumber} 旬，成功帶領可愛載具車隊與簡單中文小官員走遍歐洲 20 國！
            </div>
            <div className="flex gap-2 justify-center">
              <button
                type="button"
                onClick={() => setGameState(null)}
                className="btn-3d bg-indigo-600 hover:bg-indigo-500 text-white font-black px-5 py-2.5 rounded-2xl text-sm cursor-pointer"
              >
                🔄 再開一局
              </button>
              <button
                type="button"
                onClick={onExitToMain}
                className="btn-3d bg-slate-700 hover:bg-slate-600 text-white font-black px-5 py-2.5 rounded-2xl text-sm cursor-pointer"
              >
                🏠 回主選單
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
