import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const isWindows = process.platform === 'win32';
const result = spawnSync(isWindows ? 'gradlew.bat' : './gradlew', [':app:assembleDebug'], {
  cwd: fileURLToPath(new URL('../android/', import.meta.url)),
  shell: isWindows,
  stdio: 'inherit',
});

if (result.error) {
  console.error(result.error.message);
}
process.exitCode = result.status ?? 1;
