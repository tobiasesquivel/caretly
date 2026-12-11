import { spawn, spawnSync } from 'node:child_process';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..', '..');
const apiBin = join(root, 'artifacts', 'e2e', 'api-bin');
const project = 'clinica-e2e';
const port = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`Falta ${name}: este script lo corre playwright.config.ts.`);
  return value;
};

const compose = (...args) =>
  spawnSync('docker', ['compose', '-f', join(root, 'compose.yaml'), '-p', project, ...args], {
    stdio: ['ignore', process.stderr, process.stderr],
    env: {
      ...process.env,
      POSTGRES_PASSWORD: 'clinica',
      DB_PORT: port('E2E_DB_PORT'),
      MAILPIT_UI_PORT: port('E2E_MAILPIT_UI_PORT'),
      MAILPIT_SMTP_PORT: port('E2E_MAILPIT_SMTP_PORT'),
    },
  }).status === 0;

function down() {
  if (!compose('down', '-v', '--remove-orphans')) process.exit(1);
}

function api() {
  down();
  if (!compose('up', '-d', '--wait', 'db', 'mailpit')) process.exit(1);

  console.error(`[e2e] compilando la API en ${apiBin}`);
  const build = spawnSync(
    'dotnet',
    ['build', join(root, 'backend', 'Hosts', 'Monolith', 'Clinica.csproj'), '-o', apiBin, '-v', 'q', '-nologo'],
    { encoding: 'utf8' },
  );
  if (build.status !== 0) {
    console.error(build.stdout, build.stderr);
    process.exit(1);
  }

  const child = spawn('dotnet', [join(apiBin, 'Clinica.dll')], {
    cwd: apiBin,
    stdio: ['ignore', 'ignore', 'inherit'],
    env: {
      ...process.env,
      ASPNETCORE_ENVIRONMENT: 'Development',
      ASPNETCORE_URLS: `http://localhost:${port('E2E_API_PORT')}`,
      ConnectionStrings__Clinica: `Host=localhost;Port=${port('E2E_DB_PORT')};Database=clinica;Username=clinica;Password=clinica`,
      Demo__Enabled: 'true',
      PublicUrl: `http://localhost:${port('E2E_WEB_PORT')}`,
      Smtp__Host: 'localhost',
      Smtp__Port: port('E2E_MAILPIT_SMTP_PORT'),
    },
  });
  child.on('exit', (code) => process.exit(code ?? 1));
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
}

const commands = { api, down };
const command = commands[process.argv[2]];
if (!command) {
  console.error('Uso: node scripts/e2e-stack.mjs api|down');
  process.exit(1);
}
command();
