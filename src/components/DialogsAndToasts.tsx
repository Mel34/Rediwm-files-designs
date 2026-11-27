import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  XCircle,
  X,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ConflictState,
  ToastNotice,
  TopPlacesLayout,
  TreeMode,
} from '../types/files';
import { formatBytes } from './FileGridAndList';

export const ConflictDialog: React.FC<{
  conflict: ConflictState;
  onResolve: (action: 'replace' | 'skip' | 'keep-both') => void;
  onCancelAll: () => void;
}> = ({ conflict, onResolve, onCancelAll }) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-xl bg-[#1d2027] border border-[#343945] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#2b303a] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#f0a24b]" />
            <h2 className="text-sm font-semibold text-white">File Conflict in {conflict.destinationLabel}</h2>
          </div>
          <button
            type="button"
            onClick={onCancelAll}
            className="text-neutral-400 hover:text-white p-1 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-[13px] text-neutral-300 leading-relaxed">
            An item named <span className="font-semibold text-white">{conflict.sourceItem.name}</span> already exists in{' '}
            <span className="font-mono text-xs text-neutral-200">{conflict.destinationPath}</span>.
          </p>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-[#16181d] border border-[#2a2e38]">
              <div className="text-neutral-400 mb-1">Incoming ({conflict.operation})</div>
              <div className="font-medium text-white truncate">{conflict.sourceItem.name}</div>
              <div className="text-neutral-400 font-mono tabular-nums mt-1">
                {formatBytes(conflict.sourceItem.sizeBytes)}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#16181d] border border-[#2a2e38]">
              <div className="text-neutral-400 mb-1">Existing</div>
              <div className="font-medium text-white truncate">{conflict.existingItem.name}</div>
              <div className="text-neutral-400 font-mono tabular-nums mt-1">
                {formatBytes(conflict.existingItem.sizeBytes)}
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-[#17191f] border-t border-[#2b303a] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => onResolve('skip')}
            className="px-3.5 py-1.5 rounded-md bg-[#252832] hover:bg-[#2f3340] text-xs font-medium text-neutral-200 transition-colors cursor-pointer"
          >
            Skip
          </button>
          <button
            type="button"
            onClick={() => onResolve('keep-both')}
            className="px-3.5 py-1.5 rounded-md bg-[#252832] hover:bg-[#2f3340] text-xs font-medium text-neutral-200 transition-colors cursor-pointer"
          >
            Keep Both
          </button>
          <button
            type="button"
            onClick={() => onResolve('replace')}
            className="px-3.5 py-1.5 rounded-md bg-[#d9822b] hover:bg-[#c57424] text-xs font-semibold text-[#111317] transition-colors cursor-pointer"
          >
            Replace
          </button>
        </div>
      </div>
    </div>
  );
};

export const ToastStack: React.FC<{
  toasts: ToastNotice[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-11 right-4 z-40 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto rounded-lg bg-[#1f2229] border border-[#343945] shadow-xl px-3.5 py-2.5 flex items-start gap-2.5 text-xs"
        >
          {toast.kind === 'success' && (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          )}
          {toast.kind === 'warning' && (
            <AlertTriangle className="w-4 h-4 text-[#f0a24b] shrink-0 mt-0.5" />
          )}
          {toast.kind === 'error' && (
            <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          )}
          {toast.kind === 'info' && (
            <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
          )}

          <div className="flex-1 min-w-0">
            <div className="font-medium text-neutral-100">{toast.title}</div>
            {toast.detail && (
              <div className="text-neutral-400 mt-0.5 leading-snug">{toast.detail}</div>
            )}
          </div>

          {toast.undoLabel && toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                onDismiss(toast.id);
              }}
              className="px-2 py-1 rounded bg-[#2a2e38] hover:bg-[#353a47] text-[#f0a24b] font-medium shrink-0 cursor-pointer"
            >
              {toast.undoLabel}
            </button>
          )}

          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="text-neutral-500 hover:text-neutral-200 p-0.5 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};

export const PrototypeExplorerPanel: React.FC<{
  open: boolean;
  onClose: () => void;
  topLayout: TopPlacesLayout;
  onChangeTopLayout: (v: TopPlacesLayout) => void;
  treeMode: TreeMode;
  onChangeTreeMode: (v: TreeMode) => void;
  homeSplitEnabled: boolean;
  onToggleHomeSplit: () => void;
  useThemeIcons: boolean;
  onToggleThemeIcons: () => void;
  isUnlocked: boolean;
  onToggleUnlock: () => void;
  onAddMissingBookmarkTest: () => void;
  onRemountDevices: () => void;
  onResetBookmarks: () => void;
  onResetAll: () => void;
}> = ({
  open,
  onClose,
  topLayout,
  onChangeTopLayout,
  treeMode,
  onChangeTreeMode,
  homeSplitEnabled,
  onToggleHomeSplit,
  useThemeIcons,
  onToggleThemeIcons,
  isUnlocked,
  onToggleUnlock,
  onAddMissingBookmarkTest,
  onRemountDevices,
  onResetBookmarks,
  onResetAll,
}) => {
  if (!open) return null;

  return (
    <div className="fixed bottom-10 right-3 z-40 w-[336px] rounded-xl bg-[#1b1e24] border border-[#343945] shadow-2xl overflow-hidden text-xs">
      <div className="px-4 py-3 border-b border-[#2a2e38] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#f0a24b]" />
          <span className="font-semibold text-neutral-100">Places Prototype Controls</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-neutral-400 hover:text-white p-1 rounded cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="p-4 space-y-4">
        {/* Home / Trash / Recent UI Variants */}
        <div>
          <div className="text-[11px] font-semibold text-neutral-400 mb-2">
            Home / Trash / Recent UI
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {[
              {
                id: 'icon-bar' as TopPlacesLayout,
                title: '3-Button Icon Bar (Mockup)',
                desc: 'Compact side-by-side buttons with Trash counter & drop target',
              },
              {
                id: 'labeled-tiles' as TopPlacesLayout,
                title: 'Labeled Mini Tiles',
                desc: 'Icon + caption tiles for immediate label clarity',
              },
              {
                id: 'pinned-rows' as TopPlacesLayout,
                title: 'Pinned List Rows (Current)',
                desc: 'Full-width stacked rows above hairline divider',
              },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeTopLayout(opt.id)}
                className={`text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                  topLayout === opt.id
                    ? 'bg-[#d9822b]/15 border-[#d9822b]/65 text-white'
                    : 'bg-[#15171c] border-[#292d36] text-neutral-300 hover:border-[#393e4b]'
                }`}
              >
                <div className="font-medium">{opt.title}</div>
                <div className="text-[11px] text-neutral-400 mt-0.5">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* File Tree Mode */}
        <div>
          <div className="text-[11px] font-semibold text-neutral-400 mb-2">
            Directory Tree Exploration
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'flat' as TreeMode, label: 'Flat' },
              { id: 'inline-tree' as TreeMode, label: 'Inline Tree' },
              { id: 'split-tree' as TreeMode, label: 'Split Tree' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeTreeMode(opt.id)}
                className={`py-1.5 px-2 rounded-md border text-center font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  treeMode === opt.id
                    ? 'bg-[#d9822b]/20 border-[#d9822b] text-[#f0a24b]'
                    : 'bg-[#15171c] border-[#292d36] text-neutral-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Interaction Shortcuts & Edge-Case Tests */}
        <div className="pt-2 border-t border-[#2a2e38] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-neutral-300">Sidebar Icons</span>
            <button
              type="button"
              onClick={onToggleThemeIcons}
              className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                useThemeIcons
                  ? 'bg-[#d9822b] text-[#111317]'
                  : 'bg-[#262a33] text-neutral-200 hover:bg-[#313642]'
              }`}
            >
              {useThemeIcons ? 'RediWM Theme' : 'Flat White'}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-neutral-300">Home View Split</span>
            <button
              type="button"
              onClick={onToggleHomeSplit}
              className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                homeSplitEnabled
                  ? 'bg-[#d9822b] text-[#111317]'
                  : 'bg-[#262a33] text-neutral-200 hover:bg-[#313642]'
              }`}
            >
              {homeSplitEnabled ? 'Home + OS & Drives' : 'Home Only'}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-neutral-300">Places Padlock</span>
            <button
              type="button"
              onClick={onToggleUnlock}
              className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                isUnlocked
                  ? 'bg-[#d9822b] text-[#111317]'
                  : 'bg-[#262a33] text-neutral-200 hover:bg-[#313642]'
              }`}
            >
              {isUnlocked ? 'Unlocked (Edit)' : 'Locked (File Ops)'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 pt-1">
            <button
              type="button"
              onClick={onAddMissingBookmarkTest}
              className="px-2.5 py-1.5 rounded-md bg-[#22262f] hover:bg-[#2c313d] text-neutral-200 text-left truncate cursor-pointer"
              title="Add a bookmark pointing to a non-existent folder to test error handling"
            >
              + Missing Target Test
            </button>
            <button
              type="button"
              onClick={onRemountDevices}
              className="px-2.5 py-1.5 rounded-md bg-[#22262f] hover:bg-[#2c313d] text-neutral-200 text-left truncate cursor-pointer"
            >
              Remount Drives
            </button>
            <button
              type="button"
              onClick={onResetBookmarks}
              className="col-span-2 px-2.5 py-1.5 rounded-md bg-[#22262f] hover:bg-[#2c313d] text-neutral-200 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3 text-[#d9822b]" />
              <span>Reset XDG Places</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onResetAll}
            className="w-full px-2.5 py-1.5 rounded-md bg-[#15171c] border border-[#2a2e38] hover:border-[#3c4252] text-neutral-400 hover:text-neutral-200 transition-colors cursor-pointer"
          >
            Reset Full Filesystem &amp; Storage
          </button>
        </div>
      </div>
    </div>
  );
};
