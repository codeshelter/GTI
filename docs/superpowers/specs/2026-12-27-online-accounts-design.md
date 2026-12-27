# Online accounts: design

Approved in conversation on 2026-12-27. The server's address is not written in this public repository.

## Intent
Each player registers or logs in with an account they already have, and their progress follows them between devices.
The owner hosts the game, logins and saves on their own Proxmox server.

## Approaches
| Way | Trade-off |
|---|---|
| PocketBase (one program: web server, sign-in, database, admin page) | **Picked.** Small, easy to back up; still before version 1.0, so the version is pinned. |
| Supabase self-hosted | More mature parts, but many containers and several GB of memory. |
| Own Node server and database | Full control, but we would write and maintain the sign-in code ourselves. |

## Behaviour
- Guests play as before; saves stay on the device. The claude.ai page and the plain file never contact a server.
- On the server's copy, the title and pause screens offer the sign-in providers the owner has configured
  (Google, GitHub, Microsoft). First sign-in creates the account. There are no passwords.
- First sign-in with an empty account takes the current guest's progress, unless that player is PIN locked.
- Progress uploads by itself. If two devices diverge, the copy already on the server wins.
- Sign out removes the account's copy from the browser once it is safely uploaded (shared computers).
- "Delete account" removes the account and online save; the progress stays on the device as a guest.

## Safety
- A player can read and write only their own save.
- Accounts are created only by provider sign-in.
- An email that already has an account through one provider cannot be taken over through another.
- Microsoft addresses are not stored, because Microsoft does not check them.
- An account's player in a browser can only be played while signed in to that account.
- The administrator cannot sign in through the tunnel, only from the home network.
- Stored per player: name, email (not from Microsoft), provider id, game save.

## Not doing
Name/password login, email sending, friends, leaderboards, cheat prevention (the game runs in the browser).

## Hosting
A new Debian container, separate from other services, behind its own Cloudflare Tunnel.
The owner creates the container, the tunnel and the provider registrations; `server/setup.sh` does the rest.
