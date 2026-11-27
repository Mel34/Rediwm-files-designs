import React, { useEffect, useRef } from 'react';
import {
  FolderOpen,
  PlusSquare,
  ClipboardPaste,
  Pencil,
  Trash2,
  BookmarkPlus,
  BookmarkMinus,
  Scissors,
  Copy,
  Lock,
  Unlock,
  RotateCcw,
  FolderPlus,
} from 'lucide-react';
import { BookmarkItem, ClipboardState, FileEntry } from '../types/files';

export type ContextMenuTarget =
  | { kind: 'bookmark'; bookmark: BookmarkItem }
  | { kind: 'entry'; entry: FileEntry }
  | { kind: 'background' };

interface ContextMenuProps {
  x: number;
  y: number;
  target: ContextMenuTarget;
  clipboard: ClipboardState | null;
  isUnlocked: boolean;
  isTrashView: boolean;
  onClose: () => void;
  onOpenLocation: (path: string) => void;
  onOpenNewTab: (path: string) => void;
  onPasteInto: (destinationPath: string) => void;
  onRenameBookmark: (id: string) => void;
  onRemoveBookmark: (id: string) => void;
  onToggleUnlock: () => void;
  onAddToPlaces: (entry: FileEntry) => void;
  onCutSelected: () => void;
  onCopySelected: () => void;
  onRenameEntry: (id: string) => void;
  onTrashSelected: () => void;
  onRestoreSelected: () => void;
  onDeletePermanentlySelected: () => void;
  onNewFolder: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  x,
  y,
  target,
  clipboard,
  isUnlocked,
  isTrashView,
  onClose,
  onOpenLocation,
  onOpenNewTab,
  onPasteInto,
  onRenameBookmark,
  onRemoveBookmark,
  onToggleUnlock,
  onAddToPlaces,
  onCutSelected,
  onCopySelected,
  onRenameEntry,
  onTrashSelected,
  onRestoreSelected,
  onDeletePermanentlySelected,
  onNewFolder,
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  // Keep menu inside viewport
  const clampedX = Math.min(x, window.innerWidth - 230);
  const clampedY = Math.min(y, window.innerHeight - 280);

  const hasClipboard = Boolean(clipboard && clipboard.itemIds.length > 0);
  const clipCount = clipboard?.itemIds.length ?? 0;

  return (
    <div
      ref={menuRef}
      style={{ left: clampedX, top: clampedY }}
      className="fixed z-50 w-56 rounded-lg bg-[#1f2229] border border-[#343945] shadow-2xl py-1.5 text-[12.5px] text-neutral-200"
    >
      {target.kind === 'bookmark' && (
        <>
          <MenuItem
            icon={<FolderOpen className="w-3.5 h-3.5" />}
            label="Open"
            onClick={() => {
              onOpenLocation(target.bookmark.targetPath);
              onClose();
            }}
          />
          <MenuItem
            icon={<PlusSquare className="w-3.5 h-3.5" />}
            label="Open in New Tab"
            onClick={() => {
              onOpenNewTab(target.bookmark.targetPath);
              onClose();
            }}
          />
          <MenuItem
            icon={<ClipboardPaste className="w-3.5 h-3.5" />}
            label={
              hasClipboard
                ? `Paste ${clipCount} item${clipCount === 1 ? '' : 's'} here`
                : 'Paste into Place'
            }
            disabled={!hasClipboard}
            onClick={() => {
              onPasteInto(target.bookmark.targetPath);
              onClose();
            }}
          />
          <div className="my-1 border-t border-[#2d313c]" />
          <MenuItem
            icon={<Pencil className="w-3.5 h-3.5" />}
            label="Rename Bookmark"
            onClick={() => {
              onRenameBookmark(target.bookmark.id);
              onClose();
            }}
          />
          <MenuItem
            icon={<BookmarkMinus className="w-3.5 h-3.5 text-red-400" />}
            label="Remove from Places"
            onClick={() => {
              onRemoveBookmark(target.bookmark.id);
              onClose();
            }}
          />
          <div className="my-1 border-t border-[#2d313c]" />
          <MenuItem
            icon={
              isUnlocked ? (
                <Lock className="w-3.5 h-3.5" />
              ) : (
                <Unlock className="w-3.5 h-3.5 text-[#f0a24b]" />
              )
            }
            label={isUnlocked ? 'Lock Places' : 'Unlock Places to Reorder'}
            onClick={() => {
              onToggleUnlock();
              onClose();
            }}
          />
        </>
      )}

      {target.kind === 'entry' && (
        <>
          {isTrashView ? (
            <>
              <MenuItem
                icon={<RotateCcw className="w-3.5 h-3.5 text-[#f0a24b]" />}
                label="Restore"
                onClick={() => {
                  onRestoreSelected();
                  onClose();
                }}
              />
              <MenuItem
                icon={<Trash2 className="w-3.5 h-3.5 text-red-400" />}
                label="Delete Permanently"
                onClick={() => {
                  onDeletePermanentlySelected();
                  onClose();
                }}
              />
            </>
          ) : (
            <>
              {target.entry.type === 'folder' && (
                <>
                  <MenuItem
                    icon={<FolderOpen className="w-3.5 h-3.5" />}
                    label="Open"
                    onClick={() => {
                      onOpenLocation(target.entry.path);
                      onClose();
                    }}
                  />
                  <MenuItem
                    icon={<PlusSquare className="w-3.5 h-3.5" />}
                    label="Open in New Tab"
                    onClick={() => {
                      onOpenNewTab(target.entry.path);
                      onClose();
                    }}
                  />
                </>
              )}
              <MenuItem
                icon={<BookmarkPlus className="w-3.5 h-3.5 text-[#f0a24b]" />}
                label="Add to Places"
                onClick={() => {
                  onAddToPlaces(target.entry);
                  onClose();
                }}
              />
              <div className="my-1 border-t border-[#2d313c]" />
              <MenuItem
                icon={<Scissors className="w-3.5 h-3.5" />}
                label="Cut"
                shortcut="Ctrl+X"
                onClick={() => {
                  onCutSelected();
                  onClose();
                }}
              />
              <MenuItem
                icon={<Copy className="w-3.5 h-3.5" />}
                label="Copy"
                shortcut="Ctrl+C"
                onClick={() => {
                  onCopySelected();
                  onClose();
                }}
              />
              {target.entry.type === 'folder' && (
                <MenuItem
                  icon={<ClipboardPaste className="w-3.5 h-3.5" />}
                  label={hasClipboard ? `Paste (${clipCount})` : 'Paste'}
                  disabled={!hasClipboard}
                  onClick={() => {
                    onPasteInto(target.entry.path);
                    onClose();
                  }}
                />
              )}
              <div className="my-1 border-t border-[#2d313c]" />
              <MenuItem
                icon={<Pencil className="w-3.5 h-3.5" />}
                label="Rename"
                shortcut="F2"
                onClick={() => {
                  onRenameEntry(target.entry.id);
                  onClose();
                }}
              />
              <MenuItem
                icon={<Trash2 className="w-3.5 h-3.5 text-red-400" />}
                label="Move to Trash"
                shortcut="Del"
                onClick={() => {
                  onTrashSelected();
                  onClose();
                }}
              />
            </>
          )}
        </>
      )}

      {target.kind === 'background' && (
        <>
          <MenuItem
            icon={<FolderPlus className="w-3.5 h-3.5 text-[#f0a24b]" />}
            label="New Folder"
            onClick={() => {
              onNewFolder();
              onClose();
            }}
          />
          <MenuItem
            icon={<ClipboardPaste className="w-3.5 h-3.5" />}
            label={hasClipboard ? `Paste (${clipCount})` : 'Paste'}
            shortcut="Ctrl+V"
            disabled={!hasClipboard}
            onClick={() => {
              onPasteInto('__CURRENT__');
              onClose();
            }}
          />
        </>
      )}
    </div>
  );
};

const MenuItem: React.FC<{
  icon: React.ReactNode;
  label: string;
  shortcut?: string;
  disabled?: boolean;
  onClick: () => void;
}> = ({ icon, label, shortcut, disabled, onClick }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className={`w-full px-3 py-1.5 flex items-center gap-2.5 text-left transition-colors ${
      disabled
        ? 'text-neutral-600 cursor-not-allowed'
        : 'text-neutral-200 hover:bg-[#d9822b]/20 hover:text-white cursor-pointer'
    }`}
  >
    <span className="shrink-0 opacity-85">{icon}</span>
    <span className="flex-1 truncate">{label}</span>
    {shortcut && (
      <span className="text-[10.5px] font-mono text-neutral-500 shrink-0">{shortcut}</span>
    )}
  </button>
);
