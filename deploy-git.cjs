import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const distPath = path.join(__dirname, 'dist');
const deployPath = path.join(__dirname, '.deploy');
const remoteUrl = process.env.TEXTMOTION_REMOTE || 'https://github.com/mukeshkdesigns/TextMotion.git';

if (!fs.existsSync(distPath)) {
  console.error("dist folder not found! Please run 'npm run build' first.");
  process.exit(1);
}

try {
  if (!fs.existsSync(deployPath)) {
    fs.mkdirSync(deployPath, { recursive: true });
  }

  const gitExists = fs.existsSync(path.join(deployPath, '.git'));
  if (!gitExists) {
    console.log('Initializing .deploy repo on production branch...');
    execSync('git init', { cwd: deployPath, stdio: 'inherit' });
    execSync('git checkout -b production', { cwd: deployPath, stdio: 'inherit' });
    execSync(`git remote add origin ${remoteUrl}`, { cwd: deployPath, stdio: 'inherit' });
  }

  try {
    execSync('git config user.name "Mukesh"', { cwd: deployPath });
    execSync('git config user.email "mukeshkdesigns@gmail.com"', { cwd: deployPath });
  } catch {}

  for (const file of fs.readdirSync(deployPath)) {
    if (file !== '.git') {
      fs.rmSync(path.join(deployPath, file), { recursive: true, force: true });
    }
  }

  fs.cpSync(distPath, deployPath, { recursive: true });
  execSync('git add .', { cwd: deployPath, stdio: 'inherit' });

  try {
    execSync('git commit -m "Deploy TextMotion production build"', { cwd: deployPath, stdio: 'inherit' });
  } catch {
    console.log('No new changes to commit.');
  }

  execSync(`git push -f ${remoteUrl} production`, { cwd: deployPath, stdio: 'inherit' });
  console.log('Deployed dist/ to production branch successfully.');
} catch (err) {
  console.error('Deployment failed:', err.message);
  process.exit(1);
}

