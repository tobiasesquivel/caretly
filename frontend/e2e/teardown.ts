import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

export default function teardown(): void {
  execFileSync('node', [join(__dirname, '..', 'scripts', 'e2e-stack.mjs'), 'down'], {
    stdio: 'inherit',
  });
}
