import { existsSync, renameSync } from 'node:fs';
import { resolve } from 'node:path';
const root=resolve(import.meta.dirname,'..');const source=resolve(root,'data');
if(!existsSync(source)){console.log('No demonstration data to reset.');process.exit(0);}
const destination=resolve(root,`data-backup-${new Date().toISOString().replaceAll(/[:.]/g,'-')}`);
renameSync(source,destination);console.log(`Demo data archived to ${destination}. Restart the server for a clean session. Archive retains existing data; remove it separately when no longer needed.`);
