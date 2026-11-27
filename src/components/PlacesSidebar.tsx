import React, { useState, useRef, useEffect } from 'react';
import {
  Home,
  Trash2,
  Clock,
  Lock,
  Unlock,
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  GripVertical,
  Pencil,
  X,
  FolderTree,
  Plus,
  AlertTriangle,
  FileCode,
} from 'lucide-react';
import {
  BookmarkItem,
  FileEntry,
  TopPlacesLayout,
  TreeMode,
} from '../types/files';
import { HOME_PATH, RECENT_URI, TRASH_URI } from '../data/initialFilesystem';
import {
  SidebarFolderThemeIcon,
  SidebarHomeThemeIcon,
  SidebarTrashThemeIcon,
  SidebarRecentThemeIcon,
} from './RediwmIcons';

export interface DragPayload {
  kind: 'files' | 'bookmark';
  fileIds?: string[];
  bookmarkId?: string;
}

interface PlacesSidebarProps {
  bookmarks: BookmarkItem[];
  allFiles: FileEntry[];
  activeLocation: string;
  isUnlocked: boolean;
  onToggleUnlock: () => void;
  topLayout: TopPlacesLayout;
  treeMode: TreeMode;
  useThemeIcons: boolean;
  onCycleTreeMode: () => void;
  onNavigate: (path: string) => void;
  onReorderBookmarks: (sourceId: string, targetIndex: number) => void;
  onAddBookmarksFromFiles: (fileIds: string[], targetIndex?: number) => void;
  onRenameBookmark: (id: string, newLabel: string) => void;
  onRemoveBookmark: (id: string) => void;
  onDropFilesToTarget: (fileIds: string[], destinationPath: string, forceCopy: boolean) => void;
  onDropFilesToTrash: (fileIds: string[]) => void;
  onOpenBookmarkContextMenu: (e: React.MouseEvent, bookmark: BookmarkItem) => void;
  draggingPayload: DragPayload | null;
  onStartBookmarkDrag: (bookmarkId: string) => void;
  onEndDrag: () => void;
  trashCount: number;
  renamingBookmarkId: string | null;
  onFinishRenameBookmark: () => void;
}

export const PlacesSidebar: React.FC<PlacesSidebarProps> = ({
  bookmarks,
  allFiles,
  activeLocation,
  isUnlocked,
  onToggleUnlock,
  topLayout,
  treeMode,
  useThemeIcons,
  onCycleTreeMode,
  onNavigate,
  onReorderBookmarks,
  onAddBookmarksFromFiles,
  onRenameBookmark,
  onRemoveBookmark,
  onDropFilesToTarget,
  onDropFilesToTrash,
  onOpenBookmarkContextMenu,
  draggingPayload,
  onStartBookmarkDrag,
  onEndDrag,
  trashCount,
  renamingBookmarkId,
  onFinishRenameBookmark,
}) => {
  const [insertionIndex, setInsertionIndex] = useState<number | null>(null);
  const [hoveredTargetPath, setHoveredTargetPath] = useState<string | null>(null);
  const [hoveredTrash, setHoveredTrash] = useState(false);
  const [modifierCopy, setModifierCopy] = useState(false);
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    'dir-projects': true,
    'dir-home': true,
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const renameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (renamingBookmarkId) {
      const bm = bookmarks.find((b) => b.id === renamingBookmarkId);
      if (bm) {
        setEditingId(bm.id);
        setEditingText(bm.label);
      }
    }
  }, [renamingBookmarkId, bookmarks]);

  useEffect(() => {
    if (editingId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [editingId]);

  const commitRename = () => {
    if (editingId) {
      const trimmed = editingText.trim();
      if (trimmed) {
        onRenameBookmark(editingId, trimmed);
      }
    }
    setEditingId(null);
    onFinishRenameBookmark();
  };

  const toggleExpand = (key: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedNodes((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const getChildFolders = (parentPath: string): FileEntry[] => {
    const parent = allFiles.find((f) => f.path === parentPath && f.type === 'folder');
    if (!parent) return [];
    return allFiles
      .filter((f) => f.parentId === parent.id && f.type === 'folder')
      .sort((a, b) => a.name.localeCompare(b.name));
  };

  const getTargetEntry = (path: string): FileEntry | undefined =>
    allFiles.find((f) => f.path === path);

  const isValidDropOperation = (e: React.DragEvent): DragPayload | null => {
    if (draggingPayload) return draggingPayload;
    const raw = e.dataTransfer.getData('application/x-rediwm-drag');
    if (raw) {
      try {
        return JSON.parse(raw) as DragPayload;
      } catch {
        return null;
      }
    }
    return null;
  };

  const handleBookmarkRowDragOver = (
    e: React.DragEvent<HTMLDivElement>,
    index: number,
    bookmark: BookmarkItem
  ) => {
    const payload = draggingPayload;
    if (!payload) return;

    const isCopyMod = e.ctrlKey || e.altKey;
    setModifierCopy(isCopyMod);

    if (isUnlocked) {
      // Unlocked mode: reorder bookmarks OR pin dragged files/folders into Places
      e.preventDefault();
      e.dataTransfer.dropEffect = payload.kind === 'bookmark' ? 'move' : 'copy';
      const rect = e.currentTarget.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      const nextIdx = e.clientY < midY ? index : index + 1;
      setInsertionIndex(nextIdx);
      setHoveredTargetPath(null);
    } else {
      // Locked mode: only file drops onto bookmark targets are accepted
      if (payload.kind === 'files') {
        const target = getTargetEntry(bookmark.targetPath);
        if (target && target.type === 'folder') {
          e.preventDefault();
          e.dataTransfer.dropEffect = isCopyMod ? 'copy' : 'move';
          setHoveredTargetPath(bookmark.targetPath);
          setInsertionIndex(null);
        }
      }
    }
  };

  const handleBookmarkRowDrop = (e: React.DragEvent<HTMLDivElement>, index: number, bookmark: BookmarkItem) => {
    e.preventDefault();
    e.stopPropagation();
    const payload = isValidDropOperation(e);
    const isCopyMod = e.ctrlKey || e.altKey;
    const targetInsert = insertionIndex !== null ? insertionIndex : index;

    setInsertionIndex(null);
    setHoveredTargetPath(null);

    if (!payload) return;

    if (isUnlocked) {
      if (payload.kind === 'bookmark' && payload.bookmarkId) {
        onReorderBookmarks(payload.bookmarkId, targetInsert);
      } else if (payload.kind === 'files' && payload.fileIds?.length) {
        onAddBookmarksFromFiles(payload.fileIds, targetInsert);
      }
    } else if (payload.kind === 'files' && payload.fileIds?.length) {
      onDropFilesToTarget(payload.fileIds, bookmark.targetPath, isCopyMod);
    }

    onEndDrag();
  };

  const handlePlacesContainerDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!isUnlocked || !draggingPayload) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = draggingPayload.kind === 'bookmark' ? 'move' : 'copy';
    if (insertionIndex === null) {
      setInsertionIndex(bookmarks.length);
    }
  };

  const handlePlacesContainerDrop = (e: React.DragEvent<HTMLDivElement>) => {
    if (!isUnlocked) return;
    e.preventDefault();
    const payload = isValidDropOperation(e);
    const idx = insertionIndex ?? bookmarks.length;
    setInsertionIndex(null);
    setHoveredTargetPath(null);

    if (!payload) return;
    if (payload.kind === 'bookmark' && payload.bookmarkId) {
      onReorderBookmarks(payload.bookmarkId, idx);
    } else if (payload.kind === 'files' && payload.fileIds?.length) {
      onAddBookmarksFromFiles(payload.fileIds, idx);
    }
    onEndDrag();
  };

  const renderTreeSubfolders = (parentPath: string, depth: number, keyPrefix: string) => {
    const children = getChildFolders(parentPath);
    if (children.length === 0) return null;

    return (
      <div className="relative">
        {children.map((child) => {
          const nodeKey = `${keyPrefix}:${child.id}`;
          const subFolders = getChildFolders(child.path);
          const hasChildren = subFolders.length > 0;
          const isExpanded = !!expandedNodes[nodeKey];
          const isActive = activeLocation === child.path;
          const isDropHovered = hoveredTargetPath === child.path;

          return (
            <div key={nodeKey}>
              <div
                onClick={() => onNavigate(child.path)}
                onDragOver={(e) => {
                  if (draggingPayload?.kind === 'files' && !isUnlocked) {
                    e.preventDefault();
                    setModifierCopy(e.ctrlKey || e.altKey);
                    setHoveredTargetPath(child.path);
                  } else if (draggingPayload?.kind === 'files' && isUnlocked) {
                    e.preventDefault();
                  }
                }}
                onDragLeave={() => {
                  if (hoveredTargetPath === child.path) setHoveredTargetPath(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const payload = isValidDropOperation(e);
                  const copyMod = e.ctrlKey || e.altKey;
                  setHoveredTargetPath(null);
                  if (payload?.kind === 'files' && payload.fileIds?.length && !isUnlocked) {
                    onDropFilesToTarget(payload.fileIds, child.path, copyMod);
                  }
                  onEndDrag();
                }}
                style={{ paddingLeft: `${14 + depth * 14}px` }}
                className={`group flex items-center gap-1.5 pr-2.5 py-1.5 rounded-md cursor-pointer text-[12.5px] transition-colors relative ${
                  isDropHovered
                    ? 'bg-[#d9822b]/25 text-white ring-1 ring-[#d9822b]'
                    : isActive
                    ? 'bg-gradient-to-r from-[#d9822b]/25 via-[#d9822b]/12 to-transparent text-white font-medium'
                    : 'text-neutral-400 hover:text-neutral-100 hover:bg-white/[0.04]'
                }`}
              >
                {hasChildren ? (
                  <button
                    type="button"
                    onClick={(e) => toggleExpand(nodeKey, e)}
                    className="p-0.5 -ml-1 text-neutral-500 hover:text-neutral-200 rounded"
                    aria-label={isExpanded ? 'Collapse folder' : 'Expand folder'}
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                ) : (
                  <span className="w-3.5 shrink-0" />
                )}

                {useThemeIcons ? (
                  <SidebarFolderThemeIcon
                    xdgKind={child.xdgKind}
                    active={isActive || isExpanded}
                    className="w-4 h-3.5 shrink-0"
                  />
                ) : isExpanded || isActive ? (
                  <FolderOpen className="w-3.5 h-3.5 text-[#d9822b] shrink-0" />
                ) : (
                  <Folder className="w-3.5 h-3.5 text-neutral-400 group-hover:text-neutral-200 shrink-0" />
                )}

                <span className="truncate flex-1">{child.name}</span>

                {isDropHovered && (
                  <span className="text-[10px] font-medium text-[#f0a24b] whitespace-nowrap">
                    {modifierCopy ? 'Copy' : 'Move'}
                  </span>
                )}
              </div>
              {hasChildren && isExpanded && renderTreeSubfolders(child.path, depth + 1, keyPrefix)}
            </div>
          );
        })}
      </div>
    );
  };

  const handleTrashDragOver = (e: React.DragEvent) => {
    if (draggingPayload?.kind === 'files' && !isUnlocked) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      setHoveredTrash(true);
    }
  };

  const handleTrashDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setHoveredTrash(false);
    const payload = isValidDropOperation(e);
    if (payload?.kind === 'files' && payload.fileIds?.length && !isUnlocked) {
      onDropFilesToTrash(payload.fileIds);
    }
    onEndDrag();
  };

  const handleHomeDragOver = (e: React.DragEvent) => {
    if (draggingPayload?.kind === 'files' && !isUnlocked) {
      e.preventDefault();
      setModifierCopy(e.ctrlKey || e.altKey);
      setHoveredTargetPath(HOME_PATH);
    }
  };

  const handleHomeDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const copyMod = e.ctrlKey || e.altKey;
    setHoveredTargetPath(null);
    const payload = isValidDropOperation(e);
    if (payload?.kind === 'files' && payload.fileIds?.length && !isUnlocked) {
      onDropFilesToTarget(payload.fileIds, HOME_PATH, copyMod);
    }
    onEndDrag();
  };

  const isHomeActive = activeLocation === HOME_PATH;
  const isTrashActive = activeLocation === TRASH_URI;
  const isRecentActive = activeLocation === RECENT_URI;

  return (
    <aside className="w-[236px] shrink-0 bg-[#181a1f] border-r border-[#262932] flex flex-col h-full select-none">
      {/* Top Quick Access: Home / Trash / Recent */}
      <div className="px-3 pt-3 pb-2.5 border-b border-[#252830]">
        {topLayout === 'icon-bar' && (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onNavigate(HOME_PATH)}
              onDragOver={handleHomeDragOver}
              onDragLeave={() => hoveredTargetPath === HOME_PATH && setHoveredTargetPath(null)}
              onDrop={handleHomeDrop}
              title="Home (/home/anon)"
              className={`relative h-10 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
                hoveredTargetPath === HOME_PATH
                  ? 'bg-[#d9822b]/25 border-[#d9822b] text-white'
                  : isHomeActive
                  ? 'bg-gradient-to-b from-[#d9822b]/25 to-[#d9822b]/10 border-[#d9822b]/65 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'bg-[#20232a] border-[#2e323c] text-neutral-300 hover:bg-[#262a33] hover:text-white hover:border-[#3b404d]'
              }`}
            >
              {useThemeIcons ? (
                <SidebarHomeThemeIcon active={isHomeActive} className="w-[18px] h-[18px]" />
              ) : (
                <Home className="w-[17px] h-[17px]" />
              )}
              {isHomeActive && (
                <span className="sr-only">Active</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate(TRASH_URI)}
              onDragOver={handleTrashDragOver}
              onDragLeave={() => setHoveredTrash(false)}
              onDrop={handleTrashDrop}
              title={`Trash${trashCount > 0 ? ` (${trashCount} items)` : ''}`}
              className={`relative h-10 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
                hoveredTrash
                  ? 'bg-red-500/20 border-red-400 text-red-200'
                  : isTrashActive
                  ? 'bg-gradient-to-b from-[#d9822b]/25 to-[#d9822b]/10 border-[#d9822b]/65 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'bg-[#20232a] border-[#2e323c] text-neutral-300 hover:bg-[#262a33] hover:text-white hover:border-[#3b404d]'
              }`}
            >
              {useThemeIcons ? (
                <SidebarTrashThemeIcon
                  active={isTrashActive}
                  hasItems={trashCount > 0}
                  className="w-[18px] h-[18px]"
                />
              ) : (
                <Trash2 className="w-[17px] h-[17px]" />
              )}
              {trashCount > 0 && (
                <span className="absolute top-1.5 right-2 text-[10px] font-mono tabular-nums font-medium text-[#f0a24b] leading-none">
                  {trashCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate(RECENT_URI)}
              title="Recent files"
              className={`relative h-10 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
                isRecentActive
                  ? 'bg-gradient-to-b from-[#d9822b]/25 to-[#d9822b]/10 border-[#d9822b]/65 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'bg-[#20232a] border-[#2e323c] text-neutral-300 hover:bg-[#262a33] hover:text-white hover:border-[#3b404d]'
              }`}
            >
              {useThemeIcons ? (
                <SidebarRecentThemeIcon active={isRecentActive} className="w-[18px] h-[18px]" />
              ) : (
                <Clock className="w-[17px] h-[17px]" />
              )}
            </button>
          </div>
        )}

        {topLayout === 'labeled-tiles' && (
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => onNavigate(HOME_PATH)}
              onDragOver={handleHomeDragOver}
              onDragLeave={() => hoveredTargetPath === HOME_PATH && setHoveredTargetPath(null)}
              onDrop={handleHomeDrop}
              className={`py-2 px-1 rounded-lg border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                hoveredTargetPath === HOME_PATH
                  ? 'bg-[#d9822b]/25 border-[#d9822b] text-white'
                  : isHomeActive
                  ? 'bg-gradient-to-b from-[#d9822b]/25 to-[#d9822b]/10 border-[#d9822b]/65 text-white'
                  : 'bg-[#20232a] border-[#2e323c] text-neutral-300 hover:bg-[#262a33] hover:text-white'
              }`}
            >
              {useThemeIcons ? (
                <SidebarHomeThemeIcon active={isHomeActive} className="w-4 h-4" />
              ) : (
                <Home className="w-4 h-4" />
              )}
              <span className="text-[11px] font-medium leading-none whitespace-nowrap">Home</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate(TRASH_URI)}
              onDragOver={handleTrashDragOver}
              onDragLeave={() => setHoveredTrash(false)}
              onDrop={handleTrashDrop}
              className={`relative py-2 px-1 rounded-lg border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                hoveredTrash
                  ? 'bg-red-500/20 border-red-400 text-red-200'
                  : isTrashActive
                  ? 'bg-gradient-to-b from-[#d9822b]/25 to-[#d9822b]/10 border-[#d9822b]/65 text-white'
                  : 'bg-[#20232a] border-[#2e323c] text-neutral-300 hover:bg-[#262a33] hover:text-white'
              }`}
            >
              {useThemeIcons ? (
                <SidebarTrashThemeIcon active={isTrashActive} hasItems={trashCount > 0} className="w-4 h-4" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
              <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                Trash{trashCount > 0 ? ` (${trashCount})` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate(RECENT_URI)}
              className={`py-2 px-1 rounded-lg border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                isRecentActive
                  ? 'bg-gradient-to-b from-[#d9822b]/25 to-[#d9822b]/10 border-[#d9822b]/65 text-white'
                  : 'bg-[#20232a] border-[#2e323c] text-neutral-300 hover:bg-[#262a33] hover:text-white'
              }`}
            >
              {useThemeIcons ? (
                <SidebarRecentThemeIcon active={isRecentActive} className="w-4 h-4" />
              ) : (
                <Clock className="w-4 h-4" />
              )}
              <span className="text-[11px] font-medium leading-none whitespace-nowrap">Recent</span>
            </button>
          </div>
        )}

        {topLayout === 'pinned-rows' && (
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => onNavigate(HOME_PATH)}
              onDragOver={handleHomeDragOver}
              onDragLeave={() => hoveredTargetPath === HOME_PATH && setHoveredTargetPath(null)}
              onDrop={handleHomeDrop}
              className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] transition-colors cursor-pointer ${
                hoveredTargetPath === HOME_PATH
                  ? 'bg-[#d9822b]/25 text-white ring-1 ring-[#d9822b]'
                  : isHomeActive
                  ? 'bg-gradient-to-r from-[#d9822b]/30 via-[#d9822b]/15 to-transparent text-white font-medium'
                  : 'text-neutral-300 hover:bg-white/[0.04] hover:text-white'
              }`}
            >
              {useThemeIcons ? (
                <SidebarHomeThemeIcon active={isHomeActive} className="w-4 h-4 shrink-0" />
              ) : (
                <Home className="w-4 h-4 shrink-0" />
              )}
              <span className="truncate">Home</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate(TRASH_URI)}
              onDragOver={handleTrashDragOver}
              onDragLeave={() => setHoveredTrash(false)}
              onDrop={handleTrashDrop}
              className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] transition-colors cursor-pointer ${
                hoveredTrash
                  ? 'bg-red-500/20 text-red-200 ring-1 ring-red-400'
                  : isTrashActive
                  ? 'bg-gradient-to-r from-[#d9822b]/30 via-[#d9822b]/15 to-transparent text-white font-medium'
                  : 'text-neutral-300 hover:bg-white/[0.04] hover:text-white'
              }`}
            >
              {useThemeIcons ? (
                <SidebarTrashThemeIcon active={isTrashActive} hasItems={trashCount > 0} className="w-4 h-4 shrink-0" />
              ) : (
                <Trash2 className="w-4 h-4 shrink-0" />
              )}
              <span className="truncate flex-1 text-left">Trash</span>
              {trashCount > 0 && (
                <span className="text-[11px] font-mono tabular-nums text-neutral-400">
                  {trashCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate(RECENT_URI)}
              className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] transition-colors cursor-pointer ${
                isRecentActive
                  ? 'bg-gradient-to-r from-[#d9822b]/30 via-[#d9822b]/15 to-transparent text-white font-medium'
                  : 'text-neutral-300 hover:bg-white/[0.04] hover:text-white'
              }`}
            >
              {useThemeIcons ? (
                <SidebarRecentThemeIcon active={isRecentActive} className="w-4 h-4 shrink-0" />
              ) : (
                <Clock className="w-4 h-4 shrink-0" />
              )}
              <span className="truncate">Recent</span>
            </button>
          </div>
        )}
      </div>

      {/* Places Section Header with Tree Toggle & Padlock */}
      <div className="px-3.5 pt-3 pb-1.5 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wider text-neutral-400">
          PLACES
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onCycleTreeMode}
            title={`Directory Tree: ${
              treeMode === 'flat'
                ? 'Off (Click to enable inline tree)'
                : treeMode === 'inline-tree'
                ? 'Inline subtree (Click for split tree)'
                : 'Split tree (Click to hide)'
            }`}
            className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
              treeMode !== 'flat'
                ? 'bg-[#d9822b]/15 border-[#d9822b]/45 text-[#f0a24b]'
                : 'border-transparent text-neutral-400 hover:text-neutral-200 hover:bg-white/[0.05]'
            }`}
          >
            <FolderTree className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleUnlock}
            aria-pressed={isUnlocked}
            title={
              isUnlocked
                ? 'Places Unlocked — Drag to reorder, rename, or drop items to pin. Click to lock.'
                : 'Places Locked — Drop files on bookmarks to Move/Copy. Click to unlock editing.'
            }
            className={`p-1.5 rounded-md border transition-all cursor-pointer ${
              isUnlocked
                ? 'bg-[#d9822b]/20 border-[#d9822b]/60 text-[#f0a24b] shadow-sm'
                : 'border-transparent text-neutral-400 hover:text-neutral-100 hover:bg-white/[0.05]'
            }`}
          >
            {isUnlocked ? (
              <Unlock className="w-3.5 h-3.5" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Mode Hint Banner when Unlocked */}
      {isUnlocked && (
        <div className="mx-3 mb-1.5 px-2.5 py-1.5 rounded-md bg-[#d9822b]/10 border border-[#d9822b]/30 text-[11px] text-[#f3b673] leading-snug">
          Edit mode: drag to reorder or drop items here to pin.
        </div>
      )}

      {/* Bookmarks List */}
      <div
        className={`flex-1 overflow-y-auto rediwm-scroll px-2 pb-3 ${
          isUnlocked && draggingPayload ? 'ring-1 ring-inset ring-[#d9822b]/35 rounded-lg mx-1' : ''
        }`}
        onDragOver={handlePlacesContainerDragOver}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setInsertionIndex(null);
            setHoveredTargetPath(null);
          }
        }}
        onDrop={handlePlacesContainerDrop}
      >
        <div className="space-y-0.5 relative">
          {bookmarks.map((bookmark, index) => {
            const targetEntry = getTargetEntry(bookmark.targetPath);
            const isMissing = !targetEntry;
            const isFolderTarget = targetEntry?.type === 'folder';
            const isActive = activeLocation === bookmark.targetPath;
            const isDropHovered = hoveredTargetPath === bookmark.targetPath;
            const showInsertBefore = insertionIndex === index;
            const showInsertAfter =
              index === bookmarks.length - 1 && insertionIndex === bookmarks.length;
            const childFolders =
              treeMode === 'inline-tree' && isFolderTarget
                ? getChildFolders(bookmark.targetPath)
                : [];
            const bmNodeKey = `bm:${bookmark.id}`;
            const isExpanded = !!expandedNodes[bmNodeKey];
            const isEditing = editingId === bookmark.id;

            return (
              <React.Fragment key={bookmark.id}>
                {showInsertBefore && (
                  <div className="h-[2px] mx-1.5 my-0.5 bg-[#f0a24b] rounded-full relative">
                    <span className="absolute -left-1 -top-[3px] w-2 h-2 rounded-full bg-[#f0a24b]" />
                  </div>
                )}

                <div
                  draggable={isUnlocked && !isEditing}
                  onDragStart={(e) => {
                    if (!isUnlocked) {
                      e.preventDefault();
                      return;
                    }
                    const payload: DragPayload = { kind: 'bookmark', bookmarkId: bookmark.id };
                    e.dataTransfer.setData('application/x-rediwm-drag', JSON.stringify(payload));
                    e.dataTransfer.effectAllowed = 'move';
                    onStartBookmarkDrag(bookmark.id);
                  }}
                  onDragEnd={() => {
                    setInsertionIndex(null);
                    setHoveredTargetPath(null);
                    onEndDrag();
                  }}
                  onDragOver={(e) => handleBookmarkRowDragOver(e, index, bookmark)}
                  onDragLeave={() => {
                    if (hoveredTargetPath === bookmark.targetPath) {
                      setHoveredTargetPath(null);
                    }
                  }}
                  onDrop={(e) => handleBookmarkRowDrop(e, index, bookmark)}
                  onClick={() => {
                    if (isEditing) return;
                    onNavigate(bookmark.targetPath);
                  }}
                  onDoubleClick={() => {
                    if (isUnlocked) {
                      setEditingId(bookmark.id);
                      setEditingText(bookmark.label);
                    }
                  }}
                  onContextMenu={(e) => onOpenBookmarkContextMenu(e, bookmark)}
                  title={`${bookmark.label} (${bookmark.targetPath})${
                    isMissing ? ' — Directory missing' : ''
                  }`}
                  className={`group relative flex items-center gap-2 px-2.5 py-[7px] rounded-md text-[13px] transition-colors cursor-pointer ${
                    isDropHovered
                      ? 'bg-[#d9822b]/25 text-white ring-1 ring-[#f0a24b]'
                      : isActive
                      ? 'bg-gradient-to-r from-[#d9822b]/35 via-[#d9822b]/18 to-transparent text-white font-medium'
                      : isMissing
                      ? 'text-neutral-500 hover:bg-white/[0.03]'
                      : 'text-neutral-200 hover:bg-white/[0.045] hover:text-white'
                  }`}
                >
                  {/* Active left bar */}
                  {isActive && !isDropHovered && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#f0a24b]" />
                  )}

                  {/* Drag handle when unlocked */}
                  {isUnlocked && (
                    <GripVertical className="w-3.5 h-3.5 text-neutral-500 group-hover:text-neutral-300 shrink-0 -ml-1 cursor-grab" />
                  )}

                  {/* Inline tree chevron */}
                  {treeMode === 'inline-tree' && (
                    childFolders.length > 0 ? (
                      <button
                        type="button"
                        onClick={(e) => toggleExpand(bmNodeKey, e)}
                        className="p-0.5 -ml-1 text-neutral-500 hover:text-white rounded shrink-0"
                        aria-label={isExpanded ? 'Collapse' : 'Expand'}
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                      </button>
                    ) : (
                      <span className="w-3.5 shrink-0" />
                    )
                  )}

                  {/* Icon */}
                  {isMissing ? (
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                  ) : !isFolderTarget ? (
                    <FileCode className="w-4 h-4 text-[#d9822b] shrink-0" />
                  ) : useThemeIcons ? (
                    <SidebarFolderThemeIcon
                      xdgKind={bookmark.xdgKind}
                      active={isActive}
                      className="w-[18px] h-[16px] shrink-0"
                    />
                  ) : (
                    <Folder
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white fill-white/90' : 'text-neutral-200 fill-neutral-200/85'
                      }`}
                    />
                  )}

                  {/* Label or Inline Rename Input */}
                  {isEditing ? (
                    <input
                      ref={renameInputRef}
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename();
                        if (e.key === 'Escape') {
                          setEditingId(null);
                          onFinishRenameBookmark();
                        }
                      }}
                      onBlur={commitRename}
                      className="flex-1 min-w-0 bg-[#121418] text-white text-[12.5px] px-1.5 py-0.5 rounded border border-[#d9822b] outline-none"
                    />
                  ) : (
                    <span className={`truncate flex-1 ${isMissing ? 'line-through decoration-neutral-600' : ''}`}>
                      {bookmark.label}
                    </span>
                  )}

                  {/* File Drop Action Hint when Locked */}
                  {isDropHovered && !isUnlocked && (
                    <span className="text-[10px] font-medium text-[#f0a24b] whitespace-nowrap shrink-0">
                      {modifierCopy ? 'Copy' : 'Move'}
                    </span>
                  )}

                  {/* Hover Rename / Remove controls when Unlocked */}
                  {isUnlocked && !isEditing && (
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <button
                        type="button"
                        title="Rename bookmark label"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingId(bookmark.id);
                          setEditingText(bookmark.label);
                        }}
                        className="p-1 rounded text-neutral-400 hover:text-white hover:bg-white/10"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        title="Remove from Places (keeps folder)"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveBookmark(bookmark.id);
                        }}
                        className="p-1 rounded text-neutral-400 hover:text-red-400 hover:bg-red-500/10"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Inline Subtree */}
                {treeMode === 'inline-tree' && isExpanded && isFolderTarget && (
                  <div className="ml-2 border-l border-[#2a2e38]">
                    {renderTreeSubfolders(bookmark.targetPath, 1, bmNodeKey)}
                  </div>
                )}

                {showInsertAfter && (
                  <div className="h-[2px] mx-1.5 my-0.5 bg-[#f0a24b] rounded-full relative">
                    <span className="absolute -left-1 -top-[3px] w-2 h-2 rounded-full bg-[#f0a24b]" />
                  </div>
                )}
              </React.Fragment>
            );
          })}

          {/* Drop zone footer when unlocked */}
          {isUnlocked && (
            <div
              onDragOver={(e) => {
                if (draggingPayload) {
                  e.preventDefault();
                  setInsertionIndex(bookmarks.length);
                }
              }}
              className="mt-2 mx-1 px-2.5 py-2 rounded-md border border-dashed border-[#343844] text-[11px] text-neutral-400 flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-[#d9822b]" />
              <span>Drop folder or file to pin</span>
            </div>
          )}
        </div>

        {/* Optional Split Directory Tree Section */}
        {treeMode === 'split-tree' && (
          <div className="mt-4 pt-3 border-t border-[#252830]">
            <div className="px-2 pb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-wider text-neutral-400">
                FILE TREE
              </span>
              <span className="text-[10px] font-mono text-neutral-500">/home/anon</span>
            </div>
            <div className="space-y-0.5">
              <div
                onClick={() => onNavigate(HOME_PATH)}
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-md cursor-pointer text-[12.5px] ${
                  activeLocation === HOME_PATH
                    ? 'bg-gradient-to-r from-[#d9822b]/25 to-transparent text-white font-medium'
                    : 'text-neutral-300 hover:bg-white/[0.04]'
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => toggleExpand('split-root', e)}
                  className="p-0.5 text-neutral-500 hover:text-white rounded"
                >
                  {expandedNodes['split-root'] !== false ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                </button>
                {useThemeIcons ? (
                  <SidebarHomeThemeIcon active={activeLocation === HOME_PATH} className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Home className="w-3.5 h-3.5 text-[#d9822b]" />
                )}
                <span className="truncate">Home</span>
              </div>
              {expandedNodes['split-root'] !== false &&
                renderTreeSubfolders(HOME_PATH, 1, 'split-tree')}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
