import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const releaseDir = path.join(root, 'release');
const distDir = path.join(root, 'dist');
const phpSrcDir = path.join(root, 'php-src');

if (!fs.existsSync(distDir)) {
  console.error('dist/ folder not found. Run vite build first.');
  process.exit(1);
}

fs.rmSync(releaseDir, { recursive: true, force: true });
fs.mkdirSync(releaseDir, { recursive: true });

// 1. Copy PHP runtime source (install.php, core/, modules/, config/, sql/, api/, index.php, .htaccess, robots.txt, sitemap.php)
fs.cpSync(phpSrcDir, releaseDir, { recursive: true, force: true });

// 2. Copy built Vite frontend assets into release/dist and also lift assets & fallback HTML to release/ root
fs.cpSync(distDir, path.join(releaseDir, 'dist'), { recursive: true, force: true });
if (fs.existsSync(path.join(distDir, 'index.html'))) {
  fs.copyFileSync(path.join(distDir, 'index.html'), path.join(releaseDir, 'app.html'));
}
if (fs.existsSync(path.join(distDir, 'assets'))) {
  fs.cpSync(path.join(distDir, 'assets'), path.join(releaseDir, 'assets'), { recursive: true, force: true });
}
if (fs.existsSync(path.join(distDir, 'src'))) {
  fs.cpSync(path.join(distDir, 'src'), path.join(releaseDir, 'src'), { recursive: true, force: true });
}

// 3. Remove any non-media raw text attachments from aistudio assets in release
for (const dir of [
  path.join(releaseDir, 'assets', 'aistudio'),
  path.join(releaseDir, 'dist', 'assets', 'aistudio'),
]) {
  if (fs.existsSync(dir)) {
    for (const file of fs.readdirSync(dir)) {
      if (!/\.(webp|png|jpg|jpeg|svg|gif)$/i.test(file)) {
        fs.rmSync(path.join(dir, file), { force: true });
      }
    }
  }
}

// 4. Ensure empty writable uploads/ directory exists in release/
fs.mkdirSync(path.join(releaseDir, 'uploads'), { recursive: true });
fs.writeFileSync(path.join(releaseDir, 'uploads', '.gitkeep'), '');

console.log('Release package built successfully at /release (ready for FTP upload without Node.js or Composer).');
