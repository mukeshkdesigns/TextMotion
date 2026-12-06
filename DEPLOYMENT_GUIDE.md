# TextMotion — GitHub & Hostinger Deployment Guide

TextMotion is configured for `https://mukeshkdesigns.com/textmotion/` (`base: '/textmotion/'` + `dist/.htaccess`).

## Daily Push Workflow
```powershell
git add .
git commit -m "Describe your change"
git push
```

## Option A: GitHub Actions FTPS Auto-Deploy (Same as `Tools`)
Every push to `main` runs `npm ci && npm run build` and deploys `./dist/` to Hostinger automatically via `.github/workflows/deploy.yml`.

### One-Time Setup
1. **Hostinger hPanel → Files → FTP Accounts:**
   - **Directory:** `/public_html/textmotion`
   - **Username:** `textmotion` (creates `u618419579.textmotion`)
   - **Password:** strong password
2. **GitHub Repo → Settings → Secrets and variables → Actions:**
   Add 3 repository secrets:
   - `FTP_SERVER` → `ftp.mukeshkdesigns.com`
   - `FTP_USERNAME` → `u618419579.textmotion`
   - `FTP_PASSWORD` → *(your FTP password)*

## Option B: Hostinger Git `production` Branch Auto-Deploy (Same as `TypePair`)
1. In Hostinger hPanel → **Git**:
   - **Repository:** `mukeshkdesigns/TextMotion`
   - **Branch:** `production`
   - **Directory:** `public_html/textmotion`
2. Run locally:
   ```powershell
   npm run deploy:git
   ```
