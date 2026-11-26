import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const rootDir = path.resolve(import.meta.dirname, '..');
const outDir = path.resolve(rootDir, 'dist-demo');
const artifactDir =
  process.env.ARTIFACT_DIR ||
  '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/f2d12f21-08b9-4316-9d9d-4c21e1d7f08a';
const demoVersion = process.env.DEMO_VERSION || 'v1';
const outHtmlPath = path.join(artifactDir, `bookworm_${demoVersion}.html`);

const pwaStubPlugin = {
  name: 'stub-virtual-pwa-register',
  resolveId(id) {
    if (id === 'virtual:pwa-register') return '\0virtual:pwa-register';
    return null;
  },
  load(id) {
    if (id === '\0virtual:pwa-register') {
      return 'export function registerSW() { return () => {}; }';
    }
    return null;
  },
};

async function run() {
  fs.rmSync(outDir, { recursive: true, force: true });

  await build({
    root: rootDir,
    configFile: false,
    base: './',
    plugins: [pwaStubPlugin, react()],
    build: {
      outDir,
      emptyOutDir: true,
      cssCodeSplit: false,
      chunkSizeWarningLimit: 1500,
      assetsInlineLimit: 2000000,
      rollupOptions: {
        input: path.resolve(rootDir, 'src/main.tsx'),
        output: {
          format: 'iife',
          name: 'BookwormDemo',
          entryFileNames: 'bundle.js',
          assetFileNames: 'bundle.[ext]',
          inlineDynamicImports: true,
        },
      },
    },
  });

  const jsPath = path.join(outDir, 'bundle.js');
  const cssPath = path.join(outDir, 'bundle.css');
  const iconPath = path.join(rootDir, 'public/icons/icon.svg');

  const jsCode = fs.readFileSync(jsPath, 'utf8').replace(/<\/script>/gi, '<\\/script>');
  const cssCode = fs.existsSync(cssPath) ? fs.readFileSync(cssPath, 'utf8') : '';
  const iconSvg = fs.existsSync(iconPath)
    ? `data:image/svg+xml;base64,${Buffer.from(fs.readFileSync(iconPath)).toString('base64')}`
    : '';

  // Explicit pixel height override prevents zero-height collapse inside inline <agent-embed> iframes
  const embedHeightFix = `
html, body, #root, .app-shell {
  height: 680px !important;
  min-height: 680px !important;
  max-height: 680px !important;
  overflow: hidden !important;
}
`;

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <title>Bookworm — Live Demo</title>
    ${iconSvg ? `<link rel="icon" type="image/svg+xml" href="${iconSvg}" />` : ''}
    <style>${cssCode}\n${embedHeightFix}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>${jsCode}</script>
  </body>
</html>
`;

  fs.mkdirSync(artifactDir, { recursive: true });
  fs.writeFileSync(outHtmlPath, html, 'utf8');

  const metaPath = `${outHtmlPath}.metadata.json`;
  fs.writeFileSync(
    metaPath,
    JSON.stringify(
      {
        artifactType: 'ARTIFACT_TYPE_OTHER',
        summary: `Self-contained live playable demo of Bookworm (${demoVersion})`,
        updatedAt: new Date().toISOString(),
        userFacing: true,
      },
      null,
      2,
    ),
    'utf8',
  );

  console.log(`Built standalone demo: ${outHtmlPath} (${(html.length / 1024).toFixed(1)} KB)`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
