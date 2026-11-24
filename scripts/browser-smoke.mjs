// Start an isolated Vite server and run every browser check, failing on any error.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
const url = 'http://127.0.0.1:5187';
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5187', '--strictPort'], { stdio: ['ignore', 'pipe', 'inherit'] });
let ready = false;
server.stdout.on('data', data => { if (String(data).includes('5187')) ready = true; });
try {
  for (let attempt = 0; !ready && attempt < 100; attempt++) {
    if (server.exitCode !== null) throw Error('Vite exited before becoming ready');
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  if (!ready) throw Error('Vite startup timed out');
  for (const script of ['smoke', 'story-smoke', 'achievements-smoke', 'portraits-smoke']) {
    const child = spawn(process.execPath, [`scripts/${script}.mjs`, url], { stdio: 'inherit', timeout: 180000 });
    const [code] = await once(child, 'exit');
    if (code !== 0) throw Error(`${script} failed (${code})`);
  }
} finally { server.kill('SIGTERM'); }
