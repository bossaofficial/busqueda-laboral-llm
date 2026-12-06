// Envoltorio Node del parser JobSpy: scan.mjs solo acepta intérpretes del PATH,
// así que este script lanza el Python del venv local (local/.venv) con los mismos argumentos.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const py = [join(here, '.venv', 'Scripts', 'python.exe'), join(here, '.venv', 'bin', 'python')].find(existsSync);
if (!py) { console.error('Falta local/.venv: crea el entorno: python -m venv local/.venv y luego local/.venv/Scripts/pip install python-jobspy'); console.log('{"jobs":[]}'); process.exit(0); }
const r = spawnSync(py, [join(here, 'jobspy_scan.py'), ...process.argv.slice(2)], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 170000, env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' } });
if (r.stderr) process.stderr.write(r.stderr);
process.stdout.write(r.stdout || '{"jobs":[]}');
