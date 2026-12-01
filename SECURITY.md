# Security Policy

## Supported Versions

LinguaPulse is currently in **Public Beta (`v2.0-beta`)**. Security fixes are applied to the latest state of the default branch:

| Version | Supported |
| ------- | --------- |
| `v2.0-beta` (`main`) | Yes |
| `< 2.0.0` | No |

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for suspected security vulnerabilities.

Instead, report vulnerabilities responsibly via one of the following private channels:
1. **GitHub Security Advisories** (preferred): Use the **Security -> Advisories -> Report a vulnerability** button on the repository.
2. **Private Maintainer Contact**: If Security Advisories are not enabled on a fork, contact the repository maintainer privately with `[SECURITY]` in the subject line.

When reporting, please include:
- A clear description of the vulnerability and affected files or endpoints.
- Minimal reproduction steps or proof-of-concept payload.
- Potential impact and any suggested remediation.

We aim to acknowledge reports within **3 business days** and provide a remediation plan or patch timeline once verified.

## Architecture & Secret Handling

- **Local-First Storage**: User progress is stored locally in SQLite (`local.db`, ignored by git).
- **Optional API Keys**: `GEMINI_API_KEY` is completely optional and stored locally in `.env.local` (server-side, gitignored) or browser `localStorage` (client-side, user-entered in Settings). Never commit `.env.local` or API keys to version control.
- **Offline Exam Answer Keys**: Exam practice answer keys are intentionally shipped in local JSON files (`content/tests/*.json`) so deterministic scoring works 100% offline. LinguaPulse is designed for personal local study and self-assessment, **not** as a secure or proctored exam platform.

## Known Dependency Audit Status (`npm audit --omit=dev`)

We maintain transparency regarding runtime dependency advisories:

- The current repository targets compatibility down to **Node `18.20.4`** (see `engines.node >= 18.17.0` in `package.json`) and pins **Next.js `14.2.35`** (the latest Next.js 14 release).
- Running `npm audit --omit=dev` against Next.js `14.2.35` on Node `18.20.4` may still report remaining Next.js 14-line advisories that upstream has only patched in newer major versions.
- **Recommended Mitigation / Upgrade Path**: For internet-exposed or multi-user deployments, upgrade the runtime to **Node 20+** and migrate to **Next.js 15.5+** (or the latest supported Next.js release) to resolve remaining Next.js 14 advisories. For local single-user study on `localhost`, bind only to loopback (`127.0.0.1` / `localhost`) and do not expose the dev or local server to untrusted networks.
