import { db } from '@/db/database';

export type FolderPermissionState = 'granted' | 'prompt' | 'denied' | 'unsupported' | 'none';

export interface FolderStatus {
  supported: boolean;
  permission: FolderPermissionState;
  folderName: string | null;
}

interface DirectoryPickerWindow extends Window {
  showDirectoryPicker?: (options?: {
    mode?: 'read' | 'readwrite';
  }) => Promise<FileSystemDirectoryHandle>;
}

interface PermissionAwareHandle extends FileSystemDirectoryHandle {
  queryPermission?: (descriptor?: { mode?: 'read' | 'readwrite' }) => Promise<PermissionState>;
  requestPermission?: (descriptor?: { mode?: 'read' | 'readwrite' }) => Promise<PermissionState>;
}

export function isDirectoryPickerSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as DirectoryPickerWindow).showDirectoryPicker === 'function'
  );
}

export async function getStoredFolderStatus(): Promise<FolderStatus> {
  const supported = isDirectoryPickerSupported();
  if (!supported) {
    return { supported: false, permission: 'unsupported', folderName: null };
  }

  const stored = await db.handles.get('resumesDir');
  if (!stored) {
    return { supported: true, permission: 'none', folderName: null };
  }

  const handle = stored.handle as PermissionAwareHandle;
  if (typeof handle.queryPermission === 'function') {
    try {
      const state = await handle.queryPermission({ mode: 'readwrite' });
      return {
        supported: true,
        permission: state,
        folderName: stored.folderName,
      };
    } catch {
      return { supported: true, permission: 'prompt', folderName: stored.folderName };
    }
  }

  return { supported: true, permission: 'granted', folderName: stored.folderName };
}

export async function connectLocalFolder(): Promise<FolderStatus> {
  if (!isDirectoryPickerSupported()) {
    return { supported: false, permission: 'unsupported', folderName: null };
  }

  try {
    const picker = (window as DirectoryPickerWindow).showDirectoryPicker!;
    const handle = await picker({ mode: 'readwrite' });
    await db.handles.put({
      key: 'resumesDir',
      handle,
      folderName: handle.name,
      updatedAt: Date.now(),
    });
    return {
      supported: true,
      permission: 'granted',
      folderName: handle.name,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return getStoredFolderStatus();
    }
    throw err;
  }
}

export async function reconnectStoredFolder(): Promise<FolderStatus> {
  const stored = await db.handles.get('resumesDir');
  if (!stored) {
    return connectLocalFolder();
  }

  const handle = stored.handle as PermissionAwareHandle;
  if (typeof handle.requestPermission === 'function') {
    const state = await handle.requestPermission({ mode: 'readwrite' });
    return {
      supported: true,
      permission: state,
      folderName: stored.folderName,
    };
  }

  return {
    supported: true,
    permission: 'granted',
    folderName: stored.folderName,
  };
}

export async function disconnectLocalFolder(): Promise<void> {
  await db.handles.delete('resumesDir');
}

export async function writeFileToConnectedFolder(
  fileName: string,
  content: Blob | string,
): Promise<boolean> {
  if (!isDirectoryPickerSupported()) return false;
  const stored = await db.handles.get('resumesDir');
  if (!stored) return false;

  const handle = stored.handle as PermissionAwareHandle;
  if (typeof handle.queryPermission === 'function') {
    const perm = await handle.queryPermission({ mode: 'readwrite' });
    if (perm !== 'granted') return false;
  }

  try {
    const fileHandle = await handle.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
    return true;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return false;
    }
    throw err;
  }
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
