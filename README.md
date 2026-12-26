# Mini Vercel

GitHub repo ka link do, React (Vite) site build ho aur URL mile.

## Version 1
- Project banana (naam + repo URL)
- Deploy button
- Build logs
- Site ka URL

## Baad mein
- GitHub login, subdomain, auto-deploy, rollback

## Screens
1. Project list
2. New project form
3. Project page: Deploy button, deployment history
4. Logs page

## Data
**Project:** name, repoUrl, createdAt

**Deployment:** projectId, status, logs, url, createdAt

## APIs
| Method | Path | Kaam |
|---|---|---|
| POST | /projects | Project banao |
| GET | /projects | Saare projects |
| POST | /projects/:id/deploy | Build shuru karo |
| GET | /deployments/:id | Status aur logs |

## Status
queued -> building -> ready / failed

## Flow
API -> Queue -> Worker (Docker) -> Storage -> URL
