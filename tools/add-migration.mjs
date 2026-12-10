import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

const [name, ...only] = process.argv.slice(2);
if (!name) {
  console.error('Uso: node tools/add-migration.mjs <NombreDeLaMigracion> [Feature ...]');
  process.exit(1);
}

const backend = join(import.meta.dirname, '..', 'backend');
const features = readdirSync(join(backend, 'Features')).filter((feature) =>
  existsSync(join(backend, 'Features', feature, 'Persistence', `${feature}DbContext.cs`)),
);
const targets = [
  { context: 'PlatformDbContext', project: 'Platform', output: '../Infrastructure/Persistence/Migrations', namespace: 'Clinica.Infrastructure.Persistence.Migrations', name: 'Platform' },
  ...features.map((feature) => ({
    context: `${feature}DbContext`,
    project: 'Hosts/Monolith',
    output: `../../Features/${feature}/Persistence/Migrations`,
    namespace: `Clinica.Features.${feature}.Persistence.Migrations`,
    name: feature,
  })),
].filter((target) => only.length === 0 || only.includes(target.name));

execFileSync('dotnet', ['build', 'Clinica.slnx', '-v', 'q'], { cwd: backend, stdio: 'inherit' });
for (const target of targets) {
  execFileSync(
    'dotnet',
    ['ef', 'migrations', 'add', name, '--no-build', '--project', target.project, '--startup-project', 'Hosts/Monolith', '--context', target.context, '--output-dir', target.output, '--namespace', target.namespace],
    { cwd: backend, stdio: 'inherit', env: { ...process.env, Database__SkipInitialization: 'true' } },
  );
}

for (const stray of [join(backend, 'Hosts', 'Monolith', 'Clinica'), join(backend, 'Platform', 'Clinica')]) {
  if (!existsSync(stray)) continue;
  const walk = (dir) =>
    readdirSync(dir).flatMap((entry) => {
      const path = join(dir, entry);
      return statSync(path).isDirectory() ? walk(path) : [path];
    });
  for (const file of walk(stray)) {
    const parts = file.split(/[\\/]/);
    const feature = parts[parts.indexOf('Features') + 1];
    const destination = parts.includes('Infrastructure')
      ? join(backend, 'Infrastructure', 'Persistence', 'Migrations', parts.at(-1))
      : join(backend, 'Features', feature, 'Persistence', 'Migrations', parts.at(-1));
    renameSync(file, destination);
  }
  rmSync(stray, { recursive: true, force: true });
}
console.log('Listo. Revisá las migraciones generadas: una migración vacía se borra con dotnet ef migrations remove.');
