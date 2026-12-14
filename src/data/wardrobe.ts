import type { WardrobeItem, WardrobeSlot } from '../types/game';

export const WARDROBE_ITEMS: Record<WardrobeSlot, WardrobeItem[]> = {
  hat: [
    { id: 'detective', name: '職業／經典帽', price: 0, desc: '自動配襯目前職業帽子' },
    { id: 'none', name: '不戴帽', price: 0, desc: '露出清爽原本髮型' },
    { id: 'cap', name: '藍色棒球帽', price: 20, desc: '醒神活力實心帽' },
    { id: 'panda', name: '海洋熊貓帽', price: 35, desc: '可愛黑白熊貓耳' },
    { id: 'grad', name: '四方博士帽', price: 45, desc: '漢字小學士必備' },
    { id: 'crown', name: '黃金小皇冠', price: 60, desc: '閃亮亮神探皇冠' },
  ],
  cape: [
    { id: 'none', name: '無披風', price: 0, desc: '輕便簡潔' },
    { id: 'scarf', name: '紅領巾圍巾', price: 18, desc: '搶眼實心紅圍巾' },
    { id: 'redcape', name: '超人紅披風', price: 32, desc: '威風實心披風' },
    { id: 'starcape', name: '星空藍披風', price: 48, desc: '滿天星斗實心披風' },
  ],
  acc: [
    { id: 'none', name: '職業道具', price: 0, desc: '自動配備職業專屬工具' },
    { id: 'mag', name: '黃金放大鏡', price: 22, desc: '捕捉錯字好幫手' },
    { id: 'shades', name: '型格黑超', price: 28, desc: '維港陽光黑超墨鏡' },
    { id: 'wand', name: '星星魔法棒', price: 42, desc: '閃耀漢字魔法杖' },
  ],
  outfit: [
    { id: 'uniform', name: '偵探卡其袍', price: 0, color: '#d97706', trim: '#78350f', desc: '經典神探制服' },
    { id: 'sky', name: '天藍探險裝', price: 25, color: '#0284c7', trim: '#0c4a6e', desc: '清爽海風藍色' },
    { id: 'berry', name: '草莓紅外套', price: 25, color: '#e11d48', trim: '#881337', desc: '搶眼紅白外套' },
    { id: 'mint', name: '翡翠綠戰衣', price: 30, color: '#059669', trim: '#064e3b', desc: '大自然探索色' },
  ],
};

export const WARDROBE_TABS: { slot: WardrobeSlot; label: string; icon: string }[] = [
  { slot: 'hat', label: '帽子', icon: '🎩' },
  { slot: 'cape', label: '披風圍巾', icon: '🧣' },
  { slot: 'acc', label: '手執配件', icon: '🔍' },
  { slot: 'outfit', label: '偵探服飾', icon: '🧥' },
];
