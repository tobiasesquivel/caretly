import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const backend = join(root, 'backend');
const frontend = join(root, 'frontend');
const args = process.argv.slice(2);
const withE2e = args.includes('--e2e');
const only = args.find((a) => a.startsWith('--only='))?.slice(7).split(',');
const baseUrl = process.env['BASE_URL'] ?? 'http://localhost:4300';

const run = (command, commandArgs, cwd, env = {}) =>
  spawnSync(command, commandArgs, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, ...env },
  }).status === 0;

async function appIsUp() {
  try {
    const response = await fetch(`${baseUrl}/api/v1/health/ready`);
    return response.ok;
  } catch {
    return false;
  }
}

const stages = [
  { name: 'backend-build', run: () => run('dotnet', ['build', 'Clinica.slnx', '-v', 'q', '-nologo'], backend) },
  { name: 'backend-tests', run: () => run('dotnet', ['test', '--solution', 'Clinica.slnx', '--no-build'], backend) },
  { name: 'frontend-format', run: () => run('npm', ['run', 'format:check'], frontend) },
  { name: 'frontend-build', run: () => run('npm', ['run', 'build'], frontend) },
  { name: 'frontend-tests', run: () => run('npm', ['test'], frontend) },
  {
    name: 'e2e',
    enabled: withE2e,
    run: async () => {
      if (!(await appIsUp())) {
        console.error(`La app no responde en ${baseUrl}. Levantala (docs/development.md) o pasá BASE_URL.`);
        return false;
      }
      return run('npx', ['playwright', 'test'], frontend);
    },
  },
];

if (!existsSync(join(frontend, 'node_modules')) && !run('npm', ['ci'], frontend)) {
  console.error('npm ci falló: no se pueden correr las etapas del frontend.');
  process.exit(1);
}

const results = [];
for (const stage of stages) {
  if (stage.enabled === false || (only && !only.includes(stage.name))) {
    results.push({ name: stage.name, status: 'NOT_RUN' });
    continue;
  }
  console.log(`\n=== ${stage.name} ===`);
  const started = Date.now();
  const ok = await stage.run();
  results.push({ name: stage.name, status: ok ? 'PASS' : 'FAIL', seconds: Math.round((Date.now() - started) / 1000) });
}

console.log('\nResultado de la verificación');
for (const r of results) {
  console.log(`  ${r.status.padEnd(8)}${r.name}${r.seconds === undefined ? '' : ` (${r.seconds}s)`}`);
}
process.exit(results.some((r) => r.status === 'FAIL') ? 1 : 0);
