import type { ReactNode } from 'react';

interface ModalFrameProps {
  children: ReactNode;
  maxWidthClass?: string;
}

export function ModalFrame({ children, maxWidthClass = 'max-w-2xl' }: ModalFrameProps) {
  return (
    <div className="fixed inset-0 z-30 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
      <div
        className={`bg-white rounded-3xl border-4 border-amber-400 shadow-2xl w-full ${maxWidthClass} max-h-[90vh] overflow-hidden flex flex-col`}
      >
        {children}
      </div>
    </div>
  );
}

interface ModalHeaderProps {
  bgClass: string;
  title: string;
  onClose: () => void;
  disableClose?: boolean;
}

export function ModalHeader({ bgClass, title, onClose, disableClose }: ModalHeaderProps) {
  return (
    <div className={`${bgClass} text-white px-4 sm:px-5 py-3 flex items-center justify-between gap-2 shrink-0`}>
      <div className="font-black text-base sm:text-lg truncate">{title}</div>
      <button
        type="button"
        disabled={disableClose}
        onClick={() => {
          if (!disableClose) onClose();
        }}
        aria-label="關閉視窗"
        className={`rounded-xl px-3 py-1 font-black text-sm shrink-0 ${
          disableClose
            ? 'bg-black/25 text-white/45 cursor-not-allowed'
            : 'bg-white/20 hover:bg-white/30 cursor-pointer'
        }`}
      >
        ✕
      </button>
    </div>
  );
}

interface ProgressHeaderProps {
  bgClass: string;
  title: string;
  currentIdx: number;
  total: number;
  onClose: () => void;
  disableClose?: boolean;
}

export function ProgressHeader({
  bgClass,
  title,
  currentIdx,
  total,
  onClose,
  disableClose,
}: ProgressHeaderProps) {
  const pct = Math.round(((currentIdx + 1) / Math.max(1, total)) * 100);
  return (
    <div className={`${bgClass} text-white px-4 sm:px-5 py-3 shrink-0`}>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="font-black text-sm sm:text-base truncate">{title}</div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="bg-black/25 px-2.5 py-0.5 rounded-xl text-xs font-black">
            第 {currentIdx + 1} / {total} 題
          </span>
          <button
            type="button"
            disabled={disableClose}
            onClick={() => {
              if (!disableClose) onClose();
            }}
            aria-label="退出關卡"
            className={`rounded-xl px-2.5 py-0.5 font-black text-sm ${
              disableClose
                ? 'bg-black/25 text-white/45 cursor-not-allowed'
                : 'bg-white/20 hover:bg-white/30 cursor-pointer'
            }`}
          >
            ✕
          </button>
        </div>
      </div>
      <div className="w-full h-2 bg-black/20 rounded-full overflow-hidden">
        <div
          className="h-full bg-amber-300 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
