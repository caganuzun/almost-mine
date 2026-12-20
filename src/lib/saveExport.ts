import type { ExportFile } from './exportData';

/** Web: download the file. */
export async function saveExport(file: ExportFile): Promise<void> {
  const blob = new Blob([file.json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
