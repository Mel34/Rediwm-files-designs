import React, { useState, useRef, useEffect } from 'react';
import { FolderTileIcon, FileTileIcon, DeviceTileIcon } from './RediwmIcons';
import { FileEntry, MountedDevice } from '../types/files';
import { DragPayload } from './PlacesSidebar';
import { HOME_PATH, RECENT_URI, TRASH_URI } from '../data/initialFilesystem';
import { Trash2, RotateCcw, FolderOpen, Upload } from 'lucide-react';

interface FileGridAndListProps {
  items: FileEntry[];
  allFiles: FileEntry[];
  devices: MountedDevice[];
  homeSplitEnabled: boolean;
  viewMode: 'grid' | 'list';
  activeLocation: string;
  selectedIds: string[];
  cutItemIds: string[];
  onSelect: (ids: string[]) => void;
  onOpenItem: (entry: FileEntry) => void;
  onOpenDevice: (mountPath: string) => void;
  onEjectDevice: (deviceId: string) => void;
  onStartFileDrag: (fileIds: string[]) => void;
  onEndDrag: () => void;
  onDropFilesToFolder: (fileIds: string[], targetFolderPath: string, forceCopy: boolean) => void;
  onOpenContextMenu: (e: React.MouseEvent, entry: FileEntry | null) => void;
  renamingFileId: string | null;
  onRenameFile: (id: string, newName: string) => void;
  onFinishRenameFile: () => void;
  onEmptyTrash: () => void;
  onRestoreFromTrash: (ids: string[]) => void;
  draggingPayload: DragPayload | null;
}

export function formatBytes(bytes: number | null): string {
  if (bytes === null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(1)} GB`;
}

function formatRelativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function formatStorage(bytes: number): string {
  const gb = bytes / 1_000_000_000;
  if (gb >= 1000) return `${(gb / 1000).toFixed(1)} TB`;
  return `${gb.toFixed(0)} GB`;
}

export const FileGridAndList: React.FC<FileGridAndListProps> = ({
  items,
  allFiles,
  devices,
  homeSplitEnabled,
  viewMode,
  activeLocation,
  selectedIds,
  cutItemIds,
  onSelect,
  onOpenItem,
  onOpenDevice,
  onEjectDevice,
  onStartFileDrag,
  onEndDrag,
  onDropFilesToFolder,
  onOpenContextMenu,
  renamingFileId,
  onRenameFile,
  onFinishRenameFile,
  onEmptyTrash,
  onRestoreFromTrash,
  draggingPayload,
}) => {
  const [hoveredFolderId, setHoveredFolderId] = useState<string | null>(null);
  const [hoveredDeviceId, setHoveredDeviceId] = useState<string | null>(null);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const lastClickedIndexRef = useRef<number | null>(null);

  useEffect(() => {
    if (renamingFileId) {
      const target = items.find((i) => i.id === renamingFileId);
      if (target) {
        setEditingText(target.name);
        setTimeout(() => {
          renameInputRef.current?.focus();
          renameInputRef.current?.select();
        }, 0);
      }
    }
  }, [renamingFileId, items]);

  const handleItemClick = (e: React.MouseEvent, entry: FileEntry, index: number) => {
    e.stopPropagation();
    if (e.shiftKey && lastClickedIndexRef.current !== null) {
      const start = Math.min(lastClickedIndexRef.current, index);
      const end = Math.max(lastClickedIndexRef.current, index);
      const rangeIds = items.slice(start, end + 1).map((i) => i.id);
      onSelect(rangeIds);
      return;
    }

    if (e.ctrlKey || e.metaKey) {
      const exists = selectedIds.includes(entry.id);
      const next = exists
        ? selectedIds.filter((id) => id !== entry.id)
        : [...selectedIds, entry.id];
      onSelect(next);
      lastClickedIndexRef.current = index;
      return;
    }

    onSelect([entry.id]);
    lastClickedIndexRef.current = index;
  };

  const commitRename = () => {
    if (renamingFileId && editingText.trim()) {
      onRenameFile(renamingFileId, editingText.trim());
    }
    onFinishRenameFile();
  };

  const isTrashView = activeLocation === TRASH_URI;
  const isRecentView = activeLocation === RECENT_URI;

  return (
    <div
      className="flex-1 overflow-y-auto rediwm-scroll bg-[#15171c] p-4 relative"
      onClick={() => {
        onSelect([]);
        setSelectedDeviceId(null);
      }}
      onContextMenu={(e) => {
        if (e.target === e.currentTarget) {
          onOpenContextMenu(e, null);
        }
      }}
    >
      {/* Special Trash header strip */}
      {isTrashView && (
        <div className="mb-3 px-3.5 py-2.5 rounded-lg bg-[#1d2027] border border-[#2b303b] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-[13px] text-neutral-300">
            <Trash2 className="w-4 h-4 text-[#d9822b] shrink-0" />
            <span>
              {items.length === 0
                ? 'Trash is empty.'
                : `${items.length} item${items.length === 1 ? '' : 's'} in Trash`}
            </span>
          </div>
          {items.length > 0 && (
            <div className="flex items-center gap-2 shrink-0">
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRestoreFromTrash(selectedIds);
                  }}
                  className="px-3 py-1.5 rounded-md bg-[#262a33] hover:bg-[#313642] text-xs font-medium text-neutral-100 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#d9822b]" />
                  <span>Restore Selected</span>
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEmptyTrash();
                }}
                className="px-3 py-1.5 rounded-md bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-xs font-medium text-red-200 transition-colors cursor-pointer"
              >
                Empty Trash
              </button>
            </div>
          )}
        </div>
      )}

      {/* Special Recent notice */}
      {isRecentView && items.length > 0 && (
        <div className="mb-3 px-1 text-xs text-neutral-400">
          Recently accessed files across your folders · Drag items to Places to Copy or Move
        </div>
      )}

      {items.length === 0 ? (
        <div className="h-[62vh] flex flex-col items-center justify-center text-center px-6">
          <FolderOpen className="w-11 h-11 text-neutral-600 mb-3" />
          <p className="text-sm font-medium text-neutral-300">
            {isTrashView ? 'Trash is empty' : 'This folder is empty'}
          </p>
          <p className="text-xs text-neutral-500 mt-1 max-w-sm">
            {isTrashView
              ? 'Drag files onto the Trash icon in Places or press Delete to move items here.'
              : 'Use + New to create a folder, or drop files from another folder.'}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2.5">
          {items.map((entry, idx) => {
            const isSelected = selectedIds.includes(entry.id);
            const isCut = cutItemIds.includes(entry.id);
            const isFolderDropHover = hoveredFolderId === entry.id;
            const isRenaming = renamingFileId === entry.id;

            return (
              <div
                key={entry.id}
                draggable={!isRenaming && !isTrashView}
                onDragStart={(e) => {
                  const dragIds = isSelected ? selectedIds : [entry.id];
                  if (!isSelected) onSelect([entry.id]);
                  const payload: DragPayload = { kind: 'files', fileIds: dragIds };
                  e.dataTransfer.setData('application/x-rediwm-drag', JSON.stringify(payload));
                  e.dataTransfer.effectAllowed = 'copyMove';
                  onStartFileDrag(dragIds);
                }}
                onDragEnd={() => {
                  setHoveredFolderId(null);
                  onEndDrag();
                }}
                onDragOver={(e) => {
                  if (
                    entry.type === 'folder' &&
                    draggingPayload?.kind === 'files' &&
                    !draggingPayload.fileIds?.includes(entry.id) &&
                    !isTrashView
                  ) {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = e.ctrlKey || e.altKey ? 'copy' : 'move';
                    setHoveredFolderId(entry.id);
                  }
                }}
                onDragLeave={() => {
                  if (hoveredFolderId === entry.id) setHoveredFolderId(null);
                }}
                onDrop={(e) => {
                  if (entry.type === 'folder' && !isTrashView) {
                    e.preventDefault();
                    e.stopPropagation();
                    setHoveredFolderId(null);
                    const raw = e.dataTransfer.getData('application/x-rediwm-drag');
                    let payload = draggingPayload;
                    if (!payload && raw) {
                      try {
                        payload = JSON.parse(raw) as DragPayload;
                      } catch {
                        payload = null;
                      }
                    }
                    if (payload?.kind === 'files' && payload.fileIds?.length) {
                      onDropFilesToFolder(payload.fileIds, entry.path, e.ctrlKey || e.altKey);
                    }
                    onEndDrag();
                  }
                }}
                onClick={(e) => handleItemClick(e, entry, idx)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  if (!isRenaming) onOpenItem(entry);
                }}
                onContextMenu={(e) => {
                  e.stopPropagation();
                  if (!isSelected) onSelect([entry.id]);
                  onOpenContextMenu(e, entry);
                }}
                className={`group flex items-center gap-3.5 px-3 py-2.5 rounded-lg border transition-all cursor-pointer ${
                  isFolderDropHover
                    ? 'bg-[#d9822b]/20 border-[#f0a24b]'
                    : isSelected
                    ? 'bg-gradient-to-r from-[#d9822b]/22 to-[#d9822b]/10 border-[#d9822b]/80'
                    : 'bg-transparent border-transparent hover:bg-white/[0.035] hover:border-[#2a2e38]'
                } ${isCut ? 'opacity-50' : ''}`}
              >
                <div className="shrink-0">
                  {entry.type === 'folder' ? (
                    <FolderTileIcon
                      xdgKind={entry.xdgKind}
                      readOnly={entry.permissions === 'read-only'}
                      className="w-11 h-10"
                    />
                  ) : (
                    <FileTileIcon entry={entry} className="w-10 h-11" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  {isRenaming ? (
                    <input
                      ref={renameInputRef}
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename();
                        if (e.key === 'Escape') onFinishRenameFile();
                      }}
                      onBlur={commitRename}
                      className="w-full bg-[#101216] text-white text-[13px] px-1.5 py-0.5 rounded border border-[#d9822b] outline-none"
                    />
                  ) : (
                    <div className="text-[13.5px] font-medium text-neutral-100 truncate leading-snug">
                      {entry.name}
                    </div>
                  )}
                  <div className="text-[12px] text-neutral-400 tabular-nums mt-0.5 truncate">
                    {isRecentView
                      ? `${formatBytes(entry.sizeBytes)} · ${entry.path.replace('/home/anon', '~')}`
                      : formatBytes(entry.sizeBytes)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="w-full text-[13px]">
          <div className="grid grid-cols-[minmax(0,1fr)_110px_110px] px-3 py-1.5 text-[11.5px] font-medium text-neutral-500 border-b border-[#252832]">
            <span>Name</span>
            <span className="text-right">Size</span>
            <span className="text-right">Modified</span>
          </div>
          <div className="divide-y divide-[#1d2027]">
            {items.map((entry, idx) => {
              const isSelected = selectedIds.includes(entry.id);
              const isCut = cutItemIds.includes(entry.id);
              const isFolderDropHover = hoveredFolderId === entry.id;
              const isRenaming = renamingFileId === entry.id;

              return (
                <div
                  key={entry.id}
                  draggable={!isRenaming && !isTrashView}
                  onDragStart={(e) => {
                    const dragIds = isSelected ? selectedIds : [entry.id];
                    if (!isSelected) onSelect([entry.id]);
                    const payload: DragPayload = { kind: 'files', fileIds: dragIds };
                    e.dataTransfer.setData('application/x-rediwm-drag', JSON.stringify(payload));
                    e.dataTransfer.effectAllowed = 'copyMove';
                    onStartFileDrag(dragIds);
                  }}
                  onDragEnd={() => {
                    setHoveredFolderId(null);
                    onEndDrag();
                  }}
                  onDragOver={(e) => {
                    if (
                      entry.type === 'folder' &&
                      draggingPayload?.kind === 'files' &&
                      !draggingPayload.fileIds?.includes(entry.id) &&
                      !isTrashView
                    ) {
                      e.preventDefault();
                      setHoveredFolderId(entry.id);
                    }
                  }}
                  onDragLeave={() => {
                    if (hoveredFolderId === entry.id) setHoveredFolderId(null);
                  }}
                  onDrop={(e) => {
                    if (entry.type === 'folder' && !isTrashView) {
                      e.preventDefault();
                      e.stopPropagation();
                      setHoveredFolderId(null);
                      const raw = e.dataTransfer.getData('application/x-rediwm-drag');
                      let payload = draggingPayload;
                      if (!payload && raw) {
                        try {
                          payload = JSON.parse(raw) as DragPayload;
                        } catch {
                          payload = null;
                        }
                      }
                      if (payload?.kind === 'files' && payload.fileIds?.length) {
                        onDropFilesToFolder(payload.fileIds, entry.path, e.ctrlKey || e.altKey);
                      }
                      onEndDrag();
                    }
                  }}
                  onClick={(e) => handleItemClick(e, entry, idx)}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (!isRenaming) onOpenItem(entry);
                  }}
                  onContextMenu={(e) => {
                    e.stopPropagation();
                    if (!isSelected) onSelect([entry.id]);
                    onOpenContextMenu(e, entry);
                  }}
                  className={`grid grid-cols-[minmax(0,1fr)_110px_110px] items-center px-3 py-2 rounded-md cursor-pointer transition-colors ${
                    isFolderDropHover
                      ? 'bg-[#d9822b]/20 ring-1 ring-[#f0a24b]'
                      : isSelected
                      ? 'bg-[#d9822b]/20 text-white'
                      : 'hover:bg-white/[0.035] text-neutral-200'
                  } ${isCut ? 'opacity-50' : ''}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 pr-3">
                    {entry.type === 'folder' ? (
                      <FolderTileIcon
                        xdgKind={entry.xdgKind}
                        readOnly={entry.permissions === 'read-only'}
                        className="w-6 h-5 shrink-0"
                      />
                    ) : (
                      <FileTileIcon entry={entry} className="w-5 h-6 shrink-0" />
                    )}
                    {isRenaming ? (
                      <input
                        ref={renameInputRef}
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename();
                          if (e.key === 'Escape') onFinishRenameFile();
                        }}
                        onBlur={commitRename}
                        className="flex-1 bg-[#101216] text-white text-[13px] px-1.5 py-0.5 rounded border border-[#d9822b] outline-none"
                      />
                    ) : (
                      <span className="truncate">{entry.name}</span>
                    )}
                  </div>
                  <span className="text-right text-neutral-400 tabular-nums font-mono text-[12px]">
                    {formatBytes(entry.sizeBytes)}
                  </span>
                  <span className="text-right text-neutral-500 tabular-nums text-[12px]">
                    {formatRelativeTime(entry.modifiedAt)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Home "My Computer" Split: Separator + Virtual OS Root + Mounted Removable Devices */}
      {activeLocation === HOME_PATH && homeSplitEnabled && devices.length > 0 && (
        <section className="mt-6 pt-5 border-t border-[#252832]">
          <div className="px-1 mb-3 flex items-center justify-between">
            <h3 className="text-[11px] font-semibold tracking-wider text-neutral-400">
              SYSTEM &amp; DEVICES
            </h3>
            <span className="text-[11.5px] text-neutral-500 tabular-nums">
              {devices.length} mounted
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2.5">
            {devices.map((dev) => {
              const pct = Math.min(100, Math.round((dev.usedBytes / dev.totalBytes) * 100));
              const freeBytes = Math.max(0, dev.totalBytes - dev.usedBytes);
              const isDropHover = hoveredDeviceId === dev.id;
              const isDevSelected = selectedDeviceId === dev.id;
              const targetEntry = allFiles.find((f) => f.path === dev.mountPath);

              return (
                <div
                  key={dev.id}
                  draggable={!!targetEntry}
                  onDragStart={(e) => {
                    if (!targetEntry) {
                      e.preventDefault();
                      return;
                    }
                    const payload: DragPayload = { kind: 'files', fileIds: [targetEntry.id] };
                    e.dataTransfer.setData('application/x-rediwm-drag', JSON.stringify(payload));
                    e.dataTransfer.effectAllowed = 'copyMove';
                    onStartFileDrag([targetEntry.id]);
                  }}
                  onDragEnd={() => {
                    setHoveredDeviceId(null);
                    onEndDrag();
                  }}
                  onDragOver={(e) => {
                    if (
                      draggingPayload?.kind === 'files' &&
                      dev.kind !== 'os-root'
                    ) {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = e.ctrlKey || e.altKey ? 'copy' : 'move';
                      setHoveredDeviceId(dev.id);
                    }
                  }}
                  onDragLeave={() => {
                    if (hoveredDeviceId === dev.id) setHoveredDeviceId(null);
                  }}
                  onDrop={(e) => {
                    if (dev.kind !== 'os-root') {
                      e.preventDefault();
                      e.stopPropagation();
                      setHoveredDeviceId(null);
                      const raw = e.dataTransfer.getData('application/x-rediwm-drag');
                      let payload = draggingPayload;
                      if (!payload && raw) {
                        try {
                          payload = JSON.parse(raw) as DragPayload;
                        } catch {
                          payload = null;
                        }
                      }
                      if (payload?.kind === 'files' && payload.fileIds?.length) {
                        onDropFilesToFolder(payload.fileIds, dev.mountPath, e.ctrlKey || e.altKey);
                      }
                      onEndDrag();
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect([]);
                    setSelectedDeviceId(dev.id);
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    onOpenDevice(dev.mountPath);
                  }}
                  title={`Double-click to open ${dev.mountPath}`}
                  className={`group flex items-center gap-3.5 px-3 py-2.5 rounded-lg border transition-all cursor-pointer ${
                    isDropHover
                      ? 'bg-[#d9822b]/20 border-[#f0a24b]'
                      : isDevSelected
                      ? 'bg-gradient-to-r from-[#d9822b]/20 to-[#d9822b]/8 border-[#d9822b]/75'
                      : 'bg-[#181b21]/70 border-[#252832] hover:bg-[#1e222a] hover:border-[#343946]'
                  }`}
                >
                  <DeviceTileIcon kind={dev.kind} className="w-11 h-10 shrink-0" />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13.5px] font-medium text-neutral-100 truncate">
                        {dev.name}
                      </span>
                      {dev.removable && (
                        <button
                          type="button"
                          title={`Eject ${dev.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onEjectDevice(dev.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded text-neutral-400 hover:text-[#f0a24b] hover:bg-white/[0.07] transition-opacity shrink-0 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="text-[11.5px] text-neutral-400 tabular-nums truncate mt-0.5">
                      {dev.kind === 'os-root'
                        ? `${dev.subtitle} · ${formatStorage(freeBytes)} free`
                        : `${formatStorage(freeBytes)} free of ${formatStorage(dev.totalBytes)} · ${dev.fsType}`}
                    </div>

                    <div className="mt-1.5 h-1 w-full rounded-full bg-[#262a34] overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-[#d9822b]/80"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};

