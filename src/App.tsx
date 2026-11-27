import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  RotateCw,
  Search,
  Plus,
  Scissors,
  Copy,
  ClipboardPaste,
  Trash2,
  LayoutGrid,
  List,
  ArrowUpDown,
  Filter,
  X,
  Minus,
  Square,
  Terminal,
  SlidersHorizontal,
} from 'lucide-react';
import {
  BookmarkItem,
  ClipboardState,
  ConflictState,
  FileEntry,
  FileTab,
  MountedDevice,
  ToastNotice,
  TopPlacesLayout,
  TreeMode,
} from './types/files';
import {
  HOME_PATH,
  INITIAL_DEVICES,
  INITIAL_FILES,
  INITIAL_XDG_BOOKMARKS,
  RECENT_URI,
  ROOT_PATH,
  TRASH_URI,
} from './data/initialFilesystem';
import { RediwmAppIcon } from './components/RediwmIcons';
import { DragPayload, PlacesSidebar } from './components/PlacesSidebar';
import { FileGridAndList, formatBytes } from './components/FileGridAndList';
import { ContextMenu, ContextMenuTarget } from './components/ContextMenu';
import {
  ConflictDialog,
  PrototypeExplorerPanel,
  ToastStack,
} from './components/DialogsAndToasts';

const STORAGE_BOOKMARKS = 'rediwm_files_bookmarks_v1';
const STORAGE_FILES = 'rediwm_files_fs_v2';
const STORAGE_UI = 'rediwm_files_ui_v1';

type SortField = 'name' | 'size' | 'modified';
type FilterKind = 'all' | 'folders' | 'files';

function loadSaved<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function getLocationLabel(path: string, allFiles: FileEntry[]): string {
  if (path === HOME_PATH) return 'Home';
  if (path === ROOT_PATH) return 'OS (/)';
  if (path === TRASH_URI) return 'Trash';
  if (path === RECENT_URI) return 'Recent';
  const entry = allFiles.find((f) => f.path === path);
  if (entry) return entry.name;
  const segs = path.split('/').filter(Boolean);
  return segs[segs.length - 1] || path;
}

export default function App() {
  const [files, setFiles] = useState<FileEntry[]>(() =>
    loadSaved(STORAGE_FILES, INITIAL_FILES)
  );
  const [devices, setDevices] = useState<MountedDevice[]>(INITIAL_DEVICES);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() =>
    loadSaved(STORAGE_BOOKMARKS, INITIAL_XDG_BOOKMARKS)
  );

  const savedUi = useMemo(
    () =>
      loadSaved<{
        topLayout: TopPlacesLayout;
        treeMode: TreeMode;
        isUnlocked: boolean;
        homeSplitEnabled?: boolean;
        useThemeIcons?: boolean;
      }>(STORAGE_UI, {
        topLayout: 'icon-bar',
        treeMode: 'inline-tree',
        isUnlocked: false,
        homeSplitEnabled: true,
        useThemeIcons: true,
      }),
    []
  );

  const [topLayout, setTopLayout] = useState<TopPlacesLayout>(savedUi.topLayout);
  const [treeMode, setTreeMode] = useState<TreeMode>(savedUi.treeMode);
  const [isUnlocked, setIsUnlocked] = useState<boolean>(savedUi.isUnlocked);
  const [homeSplitEnabled, setHomeSplitEnabled] = useState<boolean>(
    savedUi.homeSplitEnabled ?? true
  );
  const [useThemeIcons, setUseThemeIcons] = useState<boolean>(
    savedUi.useThemeIcons ?? true
  );

  const [tabs, setTabs] = useState<FileTab[]>([
    {
      id: 'tab-1',
      location: '/home/anon/Downloads',
      history: ['/home/anon', '/home/anon/Downloads'],
      historyIndex: 1,
    },
  ]);
  const [activeTabId, setActiveTabId] = useState<string>('tab-1');

  const [selectedIds, setSelectedIds] = useState<string[]>(['dl-receipt-img']);
  const [clipboard, setClipboard] = useState<ClipboardState | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [filterKind, setFilterKind] = useState<FilterKind>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [draggingPayload, setDraggingPayload] = useState<DragPayload | null>(null);
  const [renamingBookmarkId, setRenamingBookmarkId] = useState<string | null>(null);
  const [renamingFileId, setRenamingFileId] = useState<string | null>(null);

  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    target: ContextMenuTarget;
  } | null>(null);

  const [conflict, setConflict] = useState<ConflictState | null>(null);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [explorerOpen, setExplorerOpen] = useState(false);

  // Persist bookmarks, filesystem, and UI settings
  useEffect(() => {
    localStorage.setItem(STORAGE_BOOKMARKS, JSON.stringify(bookmarks));
  }, [bookmarks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_FILES, JSON.stringify(files));
  }, [files]);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_UI,
      JSON.stringify({ topLayout, treeMode, isUnlocked, homeSplitEnabled, useThemeIcons })
    );
  }, [topLayout, treeMode, isUnlocked, homeSplitEnabled, useThemeIcons]);

  const pushToast = useCallback(
    (notice: Omit<ToastNotice, 'id'>, ttl = 4200) => {
      const id = uid('toast');
      setToasts((prev) => [...prev.slice(-3), { ...notice, id }]);
      if (ttl > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, ttl);
      }
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) || tabs[0],
    [tabs, activeTabId]
  );

  const activeLocation = activeTab.location;

  const navigateTo = useCallback(
    (targetPath: string) => {
      if (targetPath !== TRASH_URI && targetPath !== RECENT_URI) {
        const dest = files.find((f) => f.path === targetPath);
        if (!dest) {
          pushToast({
            kind: 'error',
            title: 'Location unavailable',
            detail: `Directory "${targetPath}" does not exist on disk.`,
          });
          return;
        }
        if (dest.type === 'file') {
          const parent = files.find((f) => f.id === dest.parentId);
          if (parent) {
            setTabs((prev) =>
              prev.map((t) => {
                if (t.id !== activeTabId) return t;
                const sliced = t.history.slice(0, t.historyIndex + 1);
                if (sliced[sliced.length - 1] === parent.path) return t;
                const nextHistory = [...sliced, parent.path];
                return {
                  ...t,
                  location: parent.path,
                  history: nextHistory,
                  historyIndex: nextHistory.length - 1,
                };
              })
            );
            setSelectedIds([dest.id]);
          }
          return;
        }
      }

      setTabs((prev) =>
        prev.map((t) => {
          if (t.id !== activeTabId) return t;
          if (t.location === targetPath) return t;
          const sliced = t.history.slice(0, t.historyIndex + 1);
          const nextHistory = [...sliced, targetPath];
          return {
            ...t,
            location: targetPath,
            history: nextHistory,
            historyIndex: nextHistory.length - 1,
          };
        })
      );
      setSelectedIds([]);
      setSearchQuery('');
    },
    [activeTabId, files, pushToast]
  );

  const openNewTab = useCallback((location: string) => {
    const id = uid('tab');
    setTabs((prev) => [
      ...prev,
      { id, location, history: [location], historyIndex: 0 },
    ]);
    setActiveTabId(id);
    setSelectedIds([]);
  }, []);

  const closeTab = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (tabs.length === 1) return;
    const idx = tabs.findIndex((t) => t.id === id);
    const nextTabs = tabs.filter((t) => t.id !== id);
    setTabs(nextTabs);
    if (activeTabId === id) {
      const nextActive = nextTabs[Math.max(0, idx - 1)];
      setActiveTabId(nextActive.id);
    }
  };

  const canGoBack = activeTab.historyIndex > 0;
  const canGoForward = activeTab.historyIndex < activeTab.history.length - 1;
  const canGoUp =
    activeLocation !== ROOT_PATH &&
    activeLocation !== TRASH_URI &&
    activeLocation !== RECENT_URI &&
    activeLocation.startsWith('/');

  const goBack = () => {
    if (!canGoBack) return;
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTabId
          ? {
              ...t,
              historyIndex: t.historyIndex - 1,
              location: t.history[t.historyIndex - 1],
            }
          : t
      )
    );
    setSelectedIds([]);
  };

  const goForward = () => {
    if (!canGoForward) return;
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTabId
          ? {
              ...t,
              historyIndex: t.historyIndex + 1,
              location: t.history[t.historyIndex + 1],
            }
          : t
      )
    );
    setSelectedIds([]);
  };

  const goUp = () => {
    if (!canGoUp) return;
    if (activeLocation.startsWith('/run/media/anon/')) {
      const rel = activeLocation.replace('/run/media/anon/', '').split('/').filter(Boolean);
      if (rel.length <= 1) {
        navigateTo(HOME_PATH);
        return;
      }
    }
    const parts = activeLocation.split('/').filter(Boolean);
    parts.pop();
    const parentPath = parts.length === 0 ? ROOT_PATH : '/' + parts.join('/');
    navigateTo(parentPath);
  };

  // Items visible in current view
  const currentItems = useMemo(() => {
    let list: FileEntry[] = [];
    if (activeLocation === TRASH_URI) {
      list = files.filter((f) => f.parentId === TRASH_URI);
    } else if (activeLocation === RECENT_URI) {
      list = files
        .filter((f) => f.type === 'file' && f.parentId !== TRASH_URI && f.accessedAt)
        .sort((a, b) => (b.accessedAt ?? 0) - (a.accessedAt ?? 0));
    } else {
      const currentFolder = files.find((f) => f.path === activeLocation);
      if (currentFolder) {
        list = files.filter((f) => f.parentId === currentFolder.id);
      }
    }

    if (filterKind === 'folders') list = list.filter((f) => f.type === 'folder');
    if (filterKind === 'files') list = list.filter((f) => f.type === 'file');

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((f) => f.name.toLowerCase().includes(q));
    }

    if (activeLocation !== RECENT_URI) {
      list = [...list].sort((a, b) => {
        if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
        let cmp = 0;
        if (sortField === 'name') cmp = a.name.localeCompare(b.name);
        else if (sortField === 'size') cmp = (a.sizeBytes ?? 0) - (b.sizeBytes ?? 0);
        else cmp = a.modifiedAt - b.modifiedAt;
        return sortAsc ? cmp : -cmp;
      });
    }

    return list;
  }, [files, activeLocation, filterKind, searchQuery, sortField, sortAsc]);

  const trashCount = useMemo(
    () => files.filter((f) => f.parentId === TRASH_URI).length,
    [files]
  );

  // Bookmark management
  const handleReorderBookmarks = useCallback(
    (sourceId: string, targetIndex: number) => {
      setBookmarks((prev) => {
        const fromIdx = prev.findIndex((b) => b.id === sourceId);
        if (fromIdx === -1) return prev;
        const next = [...prev];
        const [moved] = next.splice(fromIdx, 1);
        const adjusted = fromIdx < targetIndex ? targetIndex - 1 : targetIndex;
        const clamped = Math.max(0, Math.min(next.length, adjusted));
        next.splice(clamped, 0, moved);
        return next;
      });
    },
    []
  );

  const handleAddBookmarksFromFiles = useCallback(
    (fileIds: string[], targetIndex?: number) => {
      const entries = files.filter((f) => fileIds.includes(f.id));
      if (entries.length === 0) return;

      setBookmarks((prev) => {
        const next = [...prev];
        let insertAt = targetIndex ?? next.length;
        let addedCount = 0;

        for (const entry of entries) {
          if (next.some((b) => b.targetPath === entry.path)) {
            continue;
          }
          const newBm: BookmarkItem = {
            id: uid('bm'),
            label: entry.name,
            targetPath: entry.path,
            isXdgDefault: false,
            xdgKind: entry.xdgKind ?? 'generic',
          };
          next.splice(insertAt, 0, newBm);
          insertAt++;
          addedCount++;
        }

        if (addedCount > 0) {
          pushToast({
            kind: 'success',
            title: `Pinned ${addedCount} item${addedCount === 1 ? '' : 's'} to Places`,
            detail: 'Bookmark order and custom entries are saved.',
          });
        } else {
          pushToast({
            kind: 'info',
            title: 'Already in Places',
            detail: 'Selected location is already bookmarked.',
          });
        }
        return next;
      });
    },
    [files, pushToast]
  );

  const handleRenameBookmark = useCallback(
    (id: string, newLabel: string) => {
      setBookmarks((prev) =>
        prev.map((b) => (b.id === id ? { ...b, label: newLabel } : b))
      );
      pushToast({
        kind: 'info',
        title: 'Bookmark renamed',
        detail: `Display label updated to "${newLabel}". Directory on disk unchanged.`,
      });
    },
    [pushToast]
  );

  const handleRemoveBookmark = useCallback(
    (id: string) => {
      setBookmarks((prev) => {
        const idx = prev.findIndex((b) => b.id === id);
        if (idx === -1) return prev;
        const removed = prev[idx];
        const next = prev.filter((b) => b.id !== id);
        pushToast({
          kind: 'info',
          title: `Removed "${removed.label}" from Places`,
          detail: 'Underlying directory was not deleted.',
          undoLabel: 'Undo',
          onUndo: () => {
            setBookmarks((curr) => {
              if (curr.some((b) => b.id === removed.id)) return curr;
              const restored = [...curr];
              restored.splice(Math.min(idx, restored.length), 0, removed);
              return restored;
            });
          },
        });
        return next;
      });
    },
    [pushToast]
  );

  // Core File Operation Engine (reused by Drag & Drop and Context Menu Paste!)
  const makeUniqueName = (
    name: string,
    existingNames: Set<string>
  ): string => {
    if (!existingNames.has(name)) return name;
    const dot = name.lastIndexOf('.');
    const base = dot > 0 ? name.slice(0, dot) : name;
    const ext = dot > 0 ? name.slice(dot) : '';
    let counter = 1;
    while (existingNames.has(`${base} (${counter})${ext}`)) {
      counter++;
    }
    return `${base} (${counter})${ext}`;
  };

  const executeSingleTransfer = useCallback(
    (
      item: FileEntry,
      destFolder: FileEntry,
      mode: 'copy' | 'move',
      resolution?: 'replace' | 'keep-both',
      existingToReplace?: FileEntry
    ) => {
      setFiles((prev) => {
        const next = [...prev];
        const siblingNames = new Set(
          next.filter((f) => f.parentId === destFolder.id).map((f) => f.name)
        );

        let finalName = item.name;
        if (resolution === 'keep-both') {
          finalName = makeUniqueName(item.name, siblingNames);
        }

        const filtered =
          resolution === 'replace' && existingToReplace
            ? next.filter(
                (f) =>
                  f.id !== existingToReplace.id &&
                  !f.path.startsWith(`${existingToReplace.path}/`)
              )
            : next;

        if (mode === 'move') {
          const oldPrefix = item.path;
          const newPath = `${destFolder.path}/${finalName}`;
          return filtered.map((f) => {
            if (f.id === item.id) {
              return {
                ...f,
                name: finalName,
                parentId: destFolder.id,
                path: newPath,
                modifiedAt: Date.now(),
              };
            }
            if (item.type === 'folder' && f.path.startsWith(`${oldPrefix}/`)) {
              return {
                ...f,
                path: newPath + f.path.slice(oldPrefix.length),
              };
            }
            return f;
          });
        } else {
          // Copy item (and children recursively if folder)
          const cloneIdMap = new Map<string, string>();
          const rootNewId = uid('item');
          cloneIdMap.set(item.id, rootNewId);
          const newRootPath = `${destFolder.path}/${finalName}`;

          const clonedRoot: FileEntry = {
            ...item,
            id: rootNewId,
            name: finalName,
            parentId: destFolder.id,
            path: newRootPath,
            modifiedAt: Date.now(),
          };

          const descendants =
            item.type === 'folder'
              ? filtered.filter((f) => f.path.startsWith(`${item.path}/`))
              : [];

          for (const d of descendants) {
            cloneIdMap.set(d.id, uid('item'));
          }

          const clonedDescendants = descendants.map((d) => ({
            ...d,
            id: cloneIdMap.get(d.id)!,
            parentId: d.parentId ? cloneIdMap.get(d.parentId) ?? rootNewId : rootNewId,
            path: newRootPath + d.path.slice(item.path.length),
            modifiedAt: Date.now(),
          }));

          return [...filtered, clonedRoot, ...clonedDescendants];
        }
      });
    },
    []
  );

  const processTransferQueue = useCallback(
    (
      queue: FileEntry[],
      destinationPath: string,
      mode: 'copy' | 'move',
      completedCount = 0
    ) => {
      const destFolder = files.find(
        (f) => f.path === destinationPath && f.type === 'folder'
      );
      const destLabel = getLocationLabel(destinationPath, files);

      if (!destFolder) {
        pushToast({
          kind: 'error',
          title: `Destination not found`,
          detail: `"${destinationPath}" is missing or no longer mounted.`,
        });
        return;
      }

      if (destFolder.permissions === 'read-only') {
        pushToast({
          kind: 'error',
          title: `Permission denied (EACCES)`,
          detail: `"${destFolder.name}" is read-only and cannot be modified.`,
        });
        return;
      }

      let processed = completedCount;
      for (let i = 0; i < queue.length; i++) {
        const item = queue[i];

        // Prevent moving/copying a folder into itself or descendant
        if (
          item.type === 'folder' &&
          (destFolder.path === item.path ||
            destFolder.path.startsWith(`${item.path}/`))
        ) {
          pushToast({
            kind: 'warning',
            title: 'Invalid operation',
            detail: `Cannot ${mode} "${item.name}" into itself.`,
          });
          continue;
        }

        // No-op if moving into the same parent folder
        if (mode === 'move' && item.parentId === destFolder.id) {
          continue;
        }

        const existing = files.find(
          (f) => f.parentId === destFolder.id && f.name === item.name
        );

        if (existing) {
          setConflict({
            operation: mode,
            sourceItem: item,
            existingItem: existing,
            destinationPath: destFolder.path,
            destinationLabel: destLabel,
            remainingItems: queue.slice(i + 1),
          });
          return;
        }

        executeSingleTransfer(item, destFolder, mode);
        processed++;
      }

      if (processed > 0) {
        pushToast({
          kind: 'success',
          title: `${mode === 'copy' ? 'Copied' : 'Moved'} ${processed} item${
            processed === 1 ? '' : 's'
          } to ${destLabel}`,
          detail: destFolder.path,
        });
        if (mode === 'move') {
          setSelectedIds([]);
        }
      }
    },
    [files, executeSingleTransfer, pushToast]
  );

  const handleResolveConflict = (action: 'replace' | 'skip' | 'keep-both') => {
    if (!conflict) return;
    const destFolder = files.find(
      (f) => f.path === conflict.destinationPath && f.type === 'folder'
    );
    const { operation, sourceItem, existingItem, destinationPath, remainingItems } =
      conflict;
    setConflict(null);

    let completed = 0;
    if (destFolder && action !== 'skip') {
      executeSingleTransfer(
        sourceItem,
        destFolder,
        operation,
        action,
        existingItem
      );
      completed = 1;
    }

    if (remainingItems.length > 0) {
      processTransferQueue(remainingItems, destinationPath, operation, completed);
    } else if (completed > 0) {
      pushToast({
        kind: 'success',
        title: `${operation === 'copy' ? 'Copied' : 'Moved'} "${sourceItem.name}" to ${
          conflict.destinationLabel
        }`,
      });
    }
  };

  const handleDropFilesToTarget = useCallback(
    (fileIds: string[], destinationPath: string, forceCopy: boolean) => {
      const itemsToTransfer = files.filter((f) => fileIds.includes(f.id));
      if (itemsToTransfer.length === 0) return;
      processTransferQueue(
        itemsToTransfer,
        destinationPath,
        forceCopy ? 'copy' : 'move'
      );
    },
    [files, processTransferQueue]
  );

  const handlePasteInto = useCallback(
    (destinationPath: string) => {
      if (!clipboard || clipboard.itemIds.length === 0) return;
      const targetPath =
        destinationPath === '__CURRENT__' ? activeLocation : destinationPath;

      if (targetPath === TRASH_URI || targetPath === RECENT_URI) {
        pushToast({
          kind: 'warning',
          title: 'Cannot paste here',
          detail: 'Select a real folder or bookmark to paste files.',
        });
        return;
      }

      const itemsToPaste = files.filter((f) => clipboard.itemIds.includes(f.id));
      processTransferQueue(itemsToPaste, targetPath, clipboard.mode === 'cut' ? 'move' : 'copy');

      if (clipboard.mode === 'cut') {
        setClipboard(null);
      }
    },
    [clipboard, activeLocation, files, processTransferQueue, pushToast]
  );

  const handleMoveToTrash = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const targets = files.filter(
        (f) => ids.includes(f.id) && f.parentId !== TRASH_URI
      );
      if (targets.length === 0) return;

      setFiles((prev) =>
        prev.map((f) =>
          ids.includes(f.id)
            ? {
                ...f,
                trashedFromParentId: f.parentId,
                trashedFromPath: f.path,
                parentId: TRASH_URI,
                path: `${TRASH_URI}/${f.name}`,
              }
            : f
        )
      );
      setSelectedIds([]);
      pushToast({
        kind: 'info',
        title: `Moved ${targets.length} item${targets.length === 1 ? '' : 's'} to Trash`,
      });
    },
    [files, pushToast]
  );

  const handleRestoreFromTrash = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      setFiles((prev) =>
        prev.map((f) => {
          if (!ids.includes(f.id) || f.parentId !== TRASH_URI) return f;
          const fallbackHome = prev.find((p) => p.path === HOME_PATH);
          const restoreParent =
            prev.find((p) => p.id === f.trashedFromParentId) ?? fallbackHome;
          if (!restoreParent) return f;
          return {
            ...f,
            parentId: restoreParent.id,
            path: `${restoreParent.path}/${f.name}`,
            trashedFromParentId: undefined,
            trashedFromPath: undefined,
          };
        })
      );
      setSelectedIds([]);
      pushToast({
        kind: 'success',
        title: `Restored ${ids.length} item${ids.length === 1 ? '' : 's'} from Trash`,
      });
    },
    [pushToast]
  );

  const handleEmptyTrash = () => {
    setFiles((prev) => prev.filter((f) => f.parentId !== TRASH_URI));
    setSelectedIds([]);
    pushToast({ kind: 'info', title: 'Trash emptied' });
  };

  const handleDeletePermanently = (ids: string[]) => {
    setFiles((prev) => prev.filter((f) => !ids.includes(f.id)));
    setSelectedIds([]);
  };

  const handleNewFolder = () => {
    if (activeLocation === TRASH_URI || activeLocation === RECENT_URI) return;
    const parent = files.find((f) => f.path === activeLocation);
    if (!parent) return;
    if (parent.permissions === 'read-only') {
      pushToast({
        kind: 'error',
        title: 'Permission denied',
        detail: `"${parent.name}" is read-only.`,
      });
      return;
    }

    const existingNames = new Set(
      files.filter((f) => f.parentId === parent.id).map((f) => f.name)
    );
    const folderName = makeUniqueName('New Folder', existingNames);
    const newId = uid('dir');
    const newEntry: FileEntry = {
      id: newId,
      name: folderName,
      path: `${parent.path}/${folderName}`,
      parentId: parent.id,
      type: 'folder',
      kind: 'folder',
      sizeBytes: null,
      modifiedAt: Date.now(),
      permissions: 'read-write',
    };
    setFiles((prev) => [...prev, newEntry]);
    setSelectedIds([newId]);
    setRenamingFileId(newId);
  };

  const handleRenameFile = (id: string, newName: string) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (!target || target.name === newName) return prev;
      const parentPath = target.path.slice(0, target.path.lastIndexOf('/'));
      const nextPath = `${parentPath}/${newName}`;
      const oldPrefix = target.path;

      // Also update any bookmark pointing to this directory if renamed via filesystem (not bookmark label!)
      return prev.map((f) => {
        if (f.id === id) return { ...f, name: newName, path: nextPath };
        if (target.type === 'folder' && f.path.startsWith(`${oldPrefix}/`)) {
          return { ...f, path: nextPath + f.path.slice(oldPrefix.length) };
        }
        return f;
      });
    });
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        if (selectedIds.length > 0) {
          setClipboard({ mode: 'copy', itemIds: selectedIds });
          pushToast({
            kind: 'info',
            title: `Copied ${selectedIds.length} item${selectedIds.length === 1 ? '' : 's'}`,
          });
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'x') {
        if (selectedIds.length > 0) {
          setClipboard({ mode: 'cut', itemIds: selectedIds });
          pushToast({
            kind: 'info',
            title: `Cut ${selectedIds.length} item${selectedIds.length === 1 ? '' : 's'}`,
          });
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        if (clipboard) handlePasteInto('__CURRENT__');
      } else if (e.key === 'Delete') {
        if (selectedIds.length > 0 && activeLocation !== TRASH_URI) {
          handleMoveToTrash(selectedIds);
        }
      } else if (e.key === 'F2') {
        if (selectedIds.length === 1 && activeLocation !== TRASH_URI) {
          setRenamingFileId(selectedIds[0]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIds, clipboard, activeLocation, handlePasteInto, handleMoveToTrash, pushToast]);

  // Breadcrumbs for current location
  const breadcrumbs = useMemo(() => {
    if (activeLocation === HOME_PATH) return [{ label: 'Home', path: HOME_PATH }];
    if (activeLocation === ROOT_PATH) return [{ label: 'OS (/)', path: ROOT_PATH }];
    if (activeLocation === TRASH_URI) return [{ label: 'Trash', path: TRASH_URI }];
    if (activeLocation === RECENT_URI) return [{ label: 'Recent', path: RECENT_URI }];

    if (activeLocation.startsWith(`${HOME_PATH}/`)) {
      const rel = activeLocation.replace(HOME_PATH, '').split('/').filter(Boolean);
      const crumbs = [{ label: 'Home', path: HOME_PATH }];
      let acc = HOME_PATH;
      for (const part of rel) {
        acc += `/${part}`;
        crumbs.push({ label: part, path: acc });
      }
      return crumbs;
    }

    const matchedDev = devices.find(
      (d) => d.removable && (activeLocation === d.mountPath || activeLocation.startsWith(`${d.mountPath}/`))
    );
    if (matchedDev) {
      const rel = activeLocation.replace(matchedDev.mountPath, '').split('/').filter(Boolean);
      const crumbs = [
        { label: 'Home', path: HOME_PATH },
        { label: matchedDev.name, path: matchedDev.mountPath },
      ];
      let acc = matchedDev.mountPath;
      for (const part of rel) {
        acc += `/${part}`;
        crumbs.push({ label: part, path: acc });
      }
      return crumbs;
    }

    const parts = activeLocation.split('/').filter(Boolean);
    const crumbs = [{ label: 'OS (/)', path: ROOT_PATH }];
    let acc = '';
    for (const part of parts) {
      acc += `/${part}`;
      crumbs.push({ label: part, path: acc });
    }
    return crumbs;
  }, [activeLocation, devices]);

  // Status summary
  const statusSummary = useMemo(() => {
    if (selectedIds.length === 0) {
      if (activeLocation === HOME_PATH && homeSplitEnabled) {
        return `${currentItems.length} items · ${devices.length} devices`;
      }
      return `${currentItems.length} item${currentItems.length === 1 ? '' : 's'}`;
    }
    const sel = currentItems.filter((i) => selectedIds.includes(i.id));
    const totalBytes = sel.reduce((sum, i) => sum + (i.sizeBytes ?? 0), 0);
    const hasBytes = sel.some((i) => i.sizeBytes !== null);
    return hasBytes
      ? `${sel.length} item${sel.length === 1 ? '' : 's'} selected · ${formatBytes(totalBytes)}`
      : `${sel.length} item${sel.length === 1 ? '' : 's'} selected`;
  }, [selectedIds, currentItems, activeLocation, homeSplitEnabled, devices.length]);

  const handleEjectDevice = (deviceId: string) => {
    const dev = devices.find((d) => d.id === deviceId);
    if (!dev) return;
    setDevices((prev) => prev.filter((d) => d.id !== deviceId));
    if (activeLocation.startsWith(dev.mountPath)) {
      navigateTo(HOME_PATH);
    }
    pushToast({
      kind: 'info',
      title: `Safely ejected ${dev.name}`,
      detail: 'You can remount drives from Prototype UI.',
    });
  };

  const cycleTreeMode = () => {
    setTreeMode((prev) =>
      prev === 'flat' ? 'inline-tree' : prev === 'inline-tree' ? 'split-tree' : 'flat'
    );
  };

  const addMissingBookmarkTest = () => {
    const missingId = 'bm-missing-nas';
    if (!bookmarks.some((b) => b.id === missingId)) {
      setBookmarks((prev) => [
        ...prev,
        {
          id: missingId,
          label: 'NAS Mount (Missing)',
          targetPath: '/mnt/nas-archive',
          isXdgDefault: false,
          xdgKind: 'generic',
        },
      ]);
      pushToast({
        kind: 'warning',
        title: 'Added missing bookmark test',
        detail: 'Click or drop a file on "NAS Mount (Missing)" to verify error handling.',
      });
    }
  };

  return (
    <div className="h-screen w-screen bg-[#111317] text-neutral-100 flex flex-col overflow-hidden">
      {/* Top Window & Tab Bar */}
      <header className="h-10 bg-[#191b20] border-b border-[#252830] flex items-center justify-between px-2.5 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <div className="w-7 h-7 flex items-center justify-center shrink-0">
            <RediwmAppIcon className="w-5 h-5" />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {tabs.map((tab) => {
              const isActive = tab.id === activeTabId;
              const label = getLocationLabel(tab.location, files);
              return (
                <div
                  key={tab.id}
                  onClick={() => {
                    setActiveTabId(tab.id);
                    setSelectedIds([]);
                  }}
                  className={`group relative h-8 min-w-[140px] max-w-[200px] px-3 rounded-t-md flex items-center justify-between gap-2 text-[12.5px] cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-[#20232a] text-white font-medium'
                      : 'text-neutral-400 hover:bg-[#1e2127] hover:text-neutral-200'
                  }`}
                >
                  <span className="truncate">{label}</span>
                  {tabs.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => closeTab(tab.id, e)}
                      className="p-0.5 rounded text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer"
                      aria-label="Close tab"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#d9822b]" />
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => openNewTab(activeLocation)}
              title="New tab"
              className="w-7 h-7 rounded-md flex items-center justify-center text-neutral-400 hover:text-white hover:bg-white/[0.06] cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Window Controls */}
        <div className="flex items-center gap-1 shrink-0 pl-3 text-neutral-400">
          <button
            type="button"
            className="w-7 h-7 rounded flex items-center justify-center hover:bg-white/[0.06] hover:text-white cursor-pointer"
            title="Minimize"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            className="w-7 h-7 rounded flex items-center justify-center hover:bg-white/[0.06] hover:text-white cursor-pointer"
            title="Maximize"
          >
            <Square className="w-3 h-3" />
          </button>
          <button
            type="button"
            className="w-7 h-7 rounded flex items-center justify-center hover:bg-red-500/20 hover:text-red-300 cursor-pointer"
            title="Close"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Path & Navigation Bar */}
      <div className="h-11 bg-[#1c1e24] border-b border-[#252830] px-3 flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={!canGoBack}
            onClick={goBack}
            className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${
              canGoBack
                ? 'text-neutral-200 hover:bg-white/[0.07] cursor-pointer'
                : 'text-neutral-600 cursor-not-allowed'
            }`}
            title="Back"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!canGoForward}
            onClick={goForward}
            className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${
              canGoForward
                ? 'text-neutral-200 hover:bg-white/[0.07] cursor-pointer'
                : 'text-neutral-600 cursor-not-allowed'
            }`}
            title="Forward"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!canGoUp}
            onClick={goUp}
            className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${
              canGoUp
                ? 'text-neutral-200 hover:bg-white/[0.07] cursor-pointer'
                : 'text-neutral-600 cursor-not-allowed'
            }`}
            title="Up to parent folder"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
        </div>

        {/* Breadcrumb / Search Address Field */}
        <div className="flex-1 h-8 bg-[#14161b] border border-[#2a2e38] rounded-md px-3 flex items-center gap-1.5 min-w-0">
          {searchOpen ? (
            <div className="flex items-center gap-2 w-full">
              <Search className="w-3.5 h-3.5 text-[#f0a24b] shrink-0" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Filter in ${getLocationLabel(activeLocation, files)}...`}
                className="flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-neutral-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-neutral-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <nav className="flex items-center gap-1 text-[13px] overflow-x-auto no-scrollbar">
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={crumb.path}>
                  {idx > 0 && (
                    <ChevronRight className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                  )}
                  <button
                    type="button"
                    onClick={() => navigateTo(crumb.path)}
                    onDragOver={(e) => {
                      if (
                        draggingPayload?.kind === 'files' &&
                        crumb.path !== TRASH_URI &&
                        crumb.path !== RECENT_URI
                      ) {
                        e.preventDefault();
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (
                        draggingPayload?.kind === 'files' &&
                        draggingPayload.fileIds?.length
                      ) {
                        handleDropFilesToTarget(
                          draggingPayload.fileIds,
                          crumb.path,
                          e.ctrlKey || e.altKey
                        );
                      }
                      setDraggingPayload(null);
                    }}
                    className={`px-1.5 py-0.5 rounded whitespace-nowrap transition-colors cursor-pointer ${
                      idx === breadcrumbs.length - 1
                        ? 'text-white font-medium'
                        : 'text-neutral-400 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    {crumb.label}
                  </button>
                </React.Fragment>
              ))}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              pushToast({ kind: 'info', title: 'Directory refreshed' }, 1800)
            }
            className="w-7 h-7 rounded-md flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/[0.07] cursor-pointer"
            title="Refresh"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setSearchOpen((v) => !v);
              if (searchOpen) setSearchQuery('');
            }}
            className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
              searchOpen
                ? 'bg-[#d9822b]/20 text-[#f0a24b]'
                : 'text-neutral-300 hover:text-white hover:bg-white/[0.07]'
            }`}
            title="Search folder"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="h-11 bg-[#191b20] border-b border-[#252830] px-3 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleNewFolder}
            disabled={activeLocation === TRASH_URI || activeLocation === RECENT_URI}
            className="h-8 px-3.5 rounded-md bg-[#23262e] hover:bg-[#2b2f39] border border-[#323743] text-[12.5px] font-medium text-neutral-100 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New</span>
          </button>

          <div className="h-4 w-[1px] bg-[#2a2e38] mx-1" />

          <button
            type="button"
            disabled={selectedIds.length === 0 || activeLocation === TRASH_URI}
            onClick={() => {
              setClipboard({ mode: 'cut', itemIds: selectedIds });
              pushToast({
                kind: 'info',
                title: `Cut ${selectedIds.length} item${selectedIds.length === 1 ? '' : 's'}`,
              });
            }}
            title="Cut (Ctrl+X)"
            className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/[0.06] disabled:text-neutral-600 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed"
          >
            <Scissors className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={selectedIds.length === 0 || activeLocation === TRASH_URI}
            onClick={() => {
              setClipboard({ mode: 'copy', itemIds: selectedIds });
              pushToast({
                kind: 'info',
                title: `Copied ${selectedIds.length} item${selectedIds.length === 1 ? '' : 's'}`,
              });
            }}
            title="Copy (Ctrl+C)"
            className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/[0.06] disabled:text-neutral-600 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed"
          >
            <Copy className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={!clipboard || activeLocation === TRASH_URI || activeLocation === RECENT_URI}
            onClick={() => handlePasteInto('__CURRENT__')}
            title="Paste (Ctrl+V)"
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
              clipboard
                ? 'text-[#f0a24b] hover:bg-[#d9822b]/15 cursor-pointer'
                : 'text-neutral-600 cursor-not-allowed'
            }`}
          >
            <ClipboardPaste className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={selectedIds.length === 0 || activeLocation === TRASH_URI}
            onClick={() => handleMoveToTrash(selectedIds)}
            title="Move to Trash (Del)"
            className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-300 hover:text-red-300 hover:bg-red-500/10 disabled:text-neutral-600 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* Right Toolbar Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center bg-[#14161b] border border-[#2a2e38] rounded-md p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              title="Grid view"
              className={`w-7 h-7 rounded flex items-center justify-center transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#c57828] text-[#111317]'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              title="List view"
              className={`w-7 h-7 rounded flex items-center justify-center transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#c57828] text-[#111317]'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              const order: SortField[] = ['name', 'size', 'modified'];
              const next = order[(order.indexOf(sortField) + 1) % order.length];
              if (next === sortField) setSortAsc((v) => !v);
              else {
                setSortField(next);
                setSortAsc(true);
              }
            }}
            className="h-8 px-3 rounded-md bg-[#23262e] hover:bg-[#2b2f39] border border-[#323743] text-[12.5px] font-medium text-neutral-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-neutral-400" />
            <span className="capitalize">{sortField}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setFilterKind((prev) =>
                prev === 'all' ? 'folders' : prev === 'folders' ? 'files' : 'all'
              )
            }
            className={`h-8 px-3 rounded-md border text-[12.5px] font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              filterKind !== 'all'
                ? 'bg-[#d9822b]/20 border-[#d9822b]/60 text-[#f0a24b]'
                : 'bg-[#23262e] hover:bg-[#2b2f39] border-[#323743] text-neutral-200'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>
              {filterKind === 'all'
                ? 'Filter'
                : filterKind === 'folders'
                ? 'Folders'
                : 'Files'}
            </span>
          </button>
        </div>
      </div>

      {/* Main Split: Places Sidebar + File Pane */}
      <div className="flex-1 flex min-h-0">
        <PlacesSidebar
          bookmarks={bookmarks}
          allFiles={files}
          activeLocation={activeLocation}
          isUnlocked={isUnlocked}
          onToggleUnlock={() => setIsUnlocked((v) => !v)}
          topLayout={topLayout}
          treeMode={treeMode}
          useThemeIcons={useThemeIcons}
          onCycleTreeMode={cycleTreeMode}
          onNavigate={navigateTo}
          onReorderBookmarks={handleReorderBookmarks}
          onAddBookmarksFromFiles={handleAddBookmarksFromFiles}
          onRenameBookmark={handleRenameBookmark}
          onRemoveBookmark={handleRemoveBookmark}
          onDropFilesToTarget={handleDropFilesToTarget}
          onDropFilesToTrash={handleMoveToTrash}
          onOpenBookmarkContextMenu={(e, bookmark) => {
            e.preventDefault();
            setContextMenu({
              x: e.clientX,
              y: e.clientY,
              target: { kind: 'bookmark', bookmark },
            });
          }}
          draggingPayload={draggingPayload}
          onStartBookmarkDrag={(bookmarkId) =>
            setDraggingPayload({ kind: 'bookmark', bookmarkId })
          }
          onEndDrag={() => setDraggingPayload(null)}
          trashCount={trashCount}
          renamingBookmarkId={renamingBookmarkId}
          onFinishRenameBookmark={() => setRenamingBookmarkId(null)}
        />

        <FileGridAndList
          items={currentItems}
          allFiles={files}
          devices={devices}
          homeSplitEnabled={homeSplitEnabled}
          viewMode={viewMode}
          activeLocation={activeLocation}
          selectedIds={selectedIds}
          cutItemIds={clipboard?.mode === 'cut' ? clipboard.itemIds : []}
          onSelect={setSelectedIds}
          onOpenDevice={(mountPath) => navigateTo(mountPath)}
          onEjectDevice={handleEjectDevice}
          onOpenItem={(entry) => {
            if (entry.type === 'folder') {
              navigateTo(entry.path);
            } else {
              setFiles((prev) =>
                prev.map((f) =>
                  f.id === entry.id ? { ...f, accessedAt: Date.now() } : f
                )
              );
              pushToast({
                kind: 'info',
                title: `Opened ${entry.name}`,
                detail: entry.path,
              });
            }
          }}
          onStartFileDrag={(fileIds) =>
            setDraggingPayload({ kind: 'files', fileIds })
          }
          onEndDrag={() => setDraggingPayload(null)}
          onDropFilesToFolder={handleDropFilesToTarget}
          onOpenContextMenu={(e, entry) => {
            e.preventDefault();
            setContextMenu({
              x: e.clientX,
              y: e.clientY,
              target: entry ? { kind: 'entry', entry } : { kind: 'background' },
            });
          }}
          renamingFileId={renamingFileId}
          onRenameFile={handleRenameFile}
          onFinishRenameFile={() => setRenamingFileId(null)}
          onEmptyTrash={handleEmptyTrash}
          onRestoreFromTrash={handleRestoreFromTrash}
          draggingPayload={draggingPayload}
        />
      </div>

      {/* Bottom Status Bar */}
      <footer className="h-8 bg-[#181a1f] border-t border-[#252830] px-3.5 flex items-center justify-between text-[12px] text-neutral-300 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="tabular-nums truncate">{statusSummary}</span>
          {clipboard && (
            <>
              <span className="text-neutral-600" aria-hidden="true">
                ·
              </span>
              <span className="text-[#f0a24b] truncate">
                {clipboard.itemIds.length} in clipboard ({clipboard.mode})
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setExplorerOpen((v) => !v)}
            className={`px-2.5 py-0.5 rounded border text-[11.5px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              explorerOpen
                ? 'bg-[#d9822b]/20 border-[#d9822b]/60 text-[#f0a24b]'
                : 'bg-[#20232a] border-[#2e323c] text-neutral-300 hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>Prototype UI</span>
          </button>

          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(activeLocation).catch(() => {});
              pushToast({
                kind: 'info',
                title: 'Current path copied',
                detail: activeLocation,
              });
            }}
            title={`Open terminal at ${activeLocation}`}
            className="w-6 h-6 rounded flex items-center justify-center text-neutral-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5" />
          </button>
        </div>
      </footer>

      {/* Context Menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          target={contextMenu.target}
          clipboard={clipboard}
          isUnlocked={isUnlocked}
          isTrashView={activeLocation === TRASH_URI}
          onClose={() => setContextMenu(null)}
          onOpenLocation={navigateTo}
          onOpenNewTab={openNewTab}
          onPasteInto={handlePasteInto}
          onRenameBookmark={(id) => {
            setIsUnlocked(true);
            setRenamingBookmarkId(id);
          }}
          onRemoveBookmark={handleRemoveBookmark}
          onToggleUnlock={() => setIsUnlocked((v) => !v)}
          onAddToPlaces={(entry) => handleAddBookmarksFromFiles([entry.id])}
          onCutSelected={() => {
            setClipboard({ mode: 'cut', itemIds: selectedIds });
            pushToast({
              kind: 'info',
              title: `Cut ${selectedIds.length} item${selectedIds.length === 1 ? '' : 's'}`,
            });
          }}
          onCopySelected={() => {
            setClipboard({ mode: 'copy', itemIds: selectedIds });
            pushToast({
              kind: 'info',
              title: `Copied ${selectedIds.length} item${selectedIds.length === 1 ? '' : 's'}`,
            });
          }}
          onRenameEntry={(id) => setRenamingFileId(id)}
          onTrashSelected={() => handleMoveToTrash(selectedIds)}
          onRestoreSelected={() => handleRestoreFromTrash(selectedIds)}
          onDeletePermanentlySelected={() => handleDeletePermanently(selectedIds)}
          onNewFolder={handleNewFolder}
        />
      )}

      {/* Conflict Dialog */}
      {conflict && (
        <ConflictDialog
          conflict={conflict}
          onResolve={handleResolveConflict}
          onCancelAll={() => setConflict(null)}
        />
      )}

      {/* Prototype Explorer Popover */}
      <PrototypeExplorerPanel
        open={explorerOpen}
        onClose={() => setExplorerOpen(false)}
        topLayout={topLayout}
        onChangeTopLayout={setTopLayout}
        treeMode={treeMode}
        onChangeTreeMode={setTreeMode}
        homeSplitEnabled={homeSplitEnabled}
        onToggleHomeSplit={() => setHomeSplitEnabled((v) => !v)}
        useThemeIcons={useThemeIcons}
        onToggleThemeIcons={() => setUseThemeIcons((v) => !v)}
        isUnlocked={isUnlocked}
        onToggleUnlock={() => setIsUnlocked((v) => !v)}
        onAddMissingBookmarkTest={addMissingBookmarkTest}
        onRemountDevices={() => {
          setDevices(INITIAL_DEVICES);
          pushToast({ kind: 'success', title: 'Mounted all removable devices' });
        }}
        onResetBookmarks={() => {
          setBookmarks(INITIAL_XDG_BOOKMARKS);
          pushToast({ kind: 'info', title: 'Places reset to XDG defaults' });
        }}
        onResetAll={() => {
          localStorage.removeItem(STORAGE_BOOKMARKS);
          localStorage.removeItem(STORAGE_FILES);
          localStorage.removeItem(STORAGE_UI);
          setBookmarks(INITIAL_XDG_BOOKMARKS);
          setFiles(INITIAL_FILES);
          setDevices(INITIAL_DEVICES);
          setTopLayout('icon-bar');
          setTreeMode('inline-tree');
          setHomeSplitEnabled(true);
          setUseThemeIcons(true);
          setIsUnlocked(false);
          navigateTo('/home/anon/Downloads');
          pushToast({ kind: 'success', title: 'Workspace reset to initial state' });
        }}
      />

      {/* Non-blocking Toasts */}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
