# Share HaqVoice

This repository contains the working local application. A GitHub repository shares the source; it does not host this Node server. GitHub Pages cannot run the API, SQLite, or provider adapters.

## Upload

1. Create a repository on GitHub. Choose Private if you want to restrict access.
2. Upload the source files from this folder, including `public`, `lib`, `scripts`, `tests`, `fixtures`, `.github`, `package.json`, `package-lock.json`, `server.mjs`, `.env.example`, `.gitignore` and the documentation. Preserve their folder structure. If using the release ZIP, extract it first; uploading a ZIP alone does not create a usable source repository.
3. Exclude `.env`, `data`, `node_modules`, `release`, logs, backups and personal uploads. These are also excluded by `.gitignore` when using Git.
4. Share the repository URL. For a private repository, invite your recipient as a collaborator.

The supplied GitHub Actions workflow runs the syntax checks and automated tests. It needs no provider keys and makes no live provider calls.

## Recipient setup

Install Node.js 24 or newer, clone or download the repository, and open a terminal in the project folder:

```powershell
npm ci
Copy-Item .env.example .env
```

Set the Sarvam, Gemini and Firecrawl keys in `.env`, then run:

```powershell
npm test
npm run build
npm start
```

On Windows, `Start-HaqVoice.cmd` also launches the app. Keep the terminal open and use the exact localhost address it prints. Each recipient runs their own instance with their own credentials and guest case data.

## Public deployment

The current server deliberately accepts only loopback addresses and rejects production mode. Public hosting needs authentication, durable private storage, encryption, retention controls, upload scanning and operational monitoring before real citizen information is accepted. Do not expose the local server through a tunnel as a production service.

Microphone capture requires a secure context (HTTPS or localhost). Browser permission, acoustic echo cancellation and real-device testing are needed to assess hands-free interruption quality. The amplitude gate rejects quieter noise; it does not identify speakers.
