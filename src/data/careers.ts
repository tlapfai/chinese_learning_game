import type { CareerDef } from '../types/game';

export const CAREERS: CareerDef[] = [
  {
    id: 'detective',
    name: '漢字小偵探',
    icon: '🕵️',
    reqClears: 0,
    perk: '錯別字巡邏與找字任務獎金 +20%',
    style: { coat: '#d97706', trim: '#78350f', pants: '#1e293b' },
  },
  {
    id: 'chef',
    name: '茶餐廳大廚',
    icon: '👨‍🍳',
    reqClears: 1,
    perk: '進食體力額外 +15%、餐車副業獎金 +30%',
    style: { coat: '#ffffff', trim: '#e2e8f0', pants: '#334155' },
  },
  {
    id: 'postman',
    name: '香港郵差',
    icon: '📮',
    reqClears: 2,
    perk: '海陸快遞與失物護送任務獎金 +30%',
    style: { coat: '#15803d', trim: '#facc15', pants: '#1e293b' },
  },
  {
    id: 'driver',
    name: '港鐵車長',
    icon: '🚆',
    reqClears: 3,
    perk: '步行加速 20%、搭公車計程車免費',
    style: { coat: '#1e3a8a', trim: '#dc2626', pants: '#0f172a' },
  },
  {
    id: 'firefighter',
    name: '香港消防員',
    icon: '🧑‍🚒',
    reqClears: 4,
    perk: '消防車滅火副業獎金 +30%、英勇防撞',
    style: { coat: '#dc2626', trim: '#facc15', pants: '#991b1b' },
  },
  {
    id: 'banker',
    name: '銀行經理',
    icon: '💼',
    reqClears: 6,
    perk: '香港銀行過關利息升級至 8%',
    style: { coat: '#0f766e', trim: '#134e4a', pants: '#0f172a' },
  },
  {
    id: 'police',
    name: '香港警探',
    icon: '👮',
    reqClears: 8,
    perk: '可巡邏抓捕 2 名劫匪關進監獄 2 分鐘並賺破案獎金',
    style: { coat: '#14532d', trim: '#052e16', pants: '#1e293b' },
  },
  {
    id: 'librarian',
    name: '博學館長',
    icon: '📚',
    reqClears: 11,
    perk: '每次完成任務額外獲得 +10 獎學金幣',
    style: { coat: '#7c3aed', trim: '#4c1d95', pants: '#312e81' },
  },
  {
    id: 'pilot',
    name: '國際機師',
    icon: '👨‍✈️',
    reqClears: 15,
    perk: '搭飛機半價、步行加速 20%、銀行 7% 利息',
    style: { coat: '#1e1b4b', trim: '#facc15', pants: '#0f172a' },
  },
];

export function getCareerById(id: string): CareerDef {
  return CAREERS.find((c) => c.id === id) ?? CAREERS[0];
}
