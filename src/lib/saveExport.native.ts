import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import type { ExportFile } from './exportData';

/** Phone: write to the cache folder and open the share sheet (Save to Files, AirDrop, email). */
export async function saveExport(file: ExportFile): Promise<void> {
  const out = new File(Paths.cache, file.name);
  if (out.exists) out.delete();
  out.create();
  out.write(file.json);
  await Sharing.shareAsync(out.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Save your data' });
}
