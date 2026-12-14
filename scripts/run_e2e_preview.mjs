import { spawn } from 'node:child_process';

const PORT = 4173;
const URL = `http://127.0.0.1:${PORT}/`;

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // keep waiting
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Preview server did not start at ${url} within ${timeoutMs}ms`);
}

async function main() {
  const preview = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
    stdio: 'ignore',
  });

  try {
    await waitForServer(URL);
    const code = await new Promise((resolve) => {
      const child = spawn('node', ['tests/e2e.spec.mjs'], {
        stdio: 'inherit',
        env: { ...process.env, APP_URL: URL },
      });
      child.on('exit', (c) => resolve(c ?? 1));
    });
    if (code !== 0) {
      process.exitCode = code;
    }
  } finally {
    preview.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
