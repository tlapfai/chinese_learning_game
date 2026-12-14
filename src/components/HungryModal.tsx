import { ModalFrame, ModalHeader } from './ModalFrame';

interface HungryModalProps {
  onWalkNearestFood: () => void;
  onClose: () => void;
}

export function HungryModal({ onWalkNearestFood, onClose }: HungryModalProps) {
  return (
    <ModalFrame maxWidthClass="max-w-md">
      <ModalHeader bgClass="bg-red-600" title="🍙 體力耗盡！好肚餓呀！" onClose={onClose} />
      <div className="p-6 text-center bg-gradient-to-b from-amber-50 to-white">
        <div className="text-6xl mb-2">😵‍💫🍜</div>
        <h2 className="text-2xl font-black text-slate-800 mb-2">要先食飽先有力做任務！</h2>
        <p className="text-slate-600 font-bold mb-5 text-sm">
          你嘅體力已經跌到 0%，快啲行去附近嘅香港餐廳買美食補充體力啦！
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onWalkNearestFood}
            className="btn-3d bg-orange-500 hover:bg-orange-400 text-white font-black px-6 py-3 rounded-2xl cursor-pointer"
          >
            🚶 行去最近香港餐廳
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn-3d bg-slate-200 hover:bg-slate-300 text-slate-700 font-black px-5 py-3 rounded-2xl cursor-pointer"
          >
            返回地圖
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}
