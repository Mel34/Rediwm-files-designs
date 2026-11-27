export type XdgKind =
  | 'home'
  | 'desktop'
  | 'documents'
  | 'downloads'
  | 'pictures'
  | 'music'
  | 'videos'
  | 'projects'
  | 'generic';

export type FileKind = 'folder' | 'code' | 'diff' | 'toml' | 'archive' | 'image' | 'text';

export interface FileEntry {
  id: string;
  name: string;
  path: string;
  parentId: string | null;
  type: 'folder' | 'file';
  kind: FileKind;
  xdgKind?: XdgKind;
  sizeBytes: number | null;
  modifiedAt: number;
  accessedAt?: number;
  permissions?: 'read-write' | 'read-only';
  previewSeed?: 'receipt' | 'patch' | 'config';
  trashedFromParentId?: string | null;
  trashedFromPath?: string;
}

export interface BookmarkItem {
  id: string;
  label: string;
  targetPath: string;
  isXdgDefault: boolean;
  xdgKind: XdgKind;
}

export type SpecialLocation = 'trash' | 'recent';

export interface FileTab {
  id: string;
  location: string; // POSIX path or 'special://trash' | 'special://recent'
  history: string[];
  historyIndex: number;
}

export interface ClipboardState {
  mode: 'copy' | 'cut';
  itemIds: string[];
}

export type TopPlacesLayout = 'icon-bar' | 'labeled-tiles' | 'pinned-rows';
export type TreeMode = 'flat' | 'inline-tree' | 'split-tree';

export interface ConflictState {
  operation: 'copy' | 'move';
  sourceItem: FileEntry;
  existingItem: FileEntry;
  destinationPath: string;
  destinationLabel: string;
  remainingItems: FileEntry[];
  applyToAll?: 'replace' | 'skip' | 'keep-both';
}

export interface ToastNotice {
  id: string;
  kind: 'info' | 'success' | 'warning' | 'error';
  title: string;
  detail?: string;
  undoLabel?: string;
  onUndo?: () => void;
}

export interface MountedDevice {
  id: string;
  name: string;
  subtitle: string;
  mountPath: string;
  kind: 'os-root' | 'usb' | 'external-ssd';
  usedBytes: number;
  totalBytes: number;
  fsType: string;
  removable: boolean;
}

