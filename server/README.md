# Your own game server: sign-in and saves

One [PocketBase](https://pocketbase.io) program serves the game, signs players in with Google, GitHub or Microsoft,
and keeps their saves. Below, `game.example.com` stands for the address you choose.

## 1. Make a container
On Proxmox, a new Debian container is enough: 1 core, 1 GB memory, 8 GB disk. Keep it separate from your other services.

## 2. Install
As root inside the container:

```bash
apt-get update && apt-get install -y git
git clone https://github.com/codeshelter/GTI.git
cd GTI
bash server/setup.sh
```

It asks for an administrator email and password, then starts the service `nusakirana` on port 8090.

## 3. Publish it with a Cloudflare Tunnel
Install `cloudflared` in the same container
([Cloudflare's instructions](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/)), then:

```bash
cloudflared tunnel login
cloudflared tunnel create nusakirana
cloudflared tunnel route dns nusakirana game.example.com
```

The last command creates the subdomain. `create` prints the tunnel's id; put it in `/etc/cloudflared/config.yml`:

```yaml
tunnel: nusakirana
credentials-file: /root/.cloudflared/TUNNEL-ID.json
ingress:
  - hostname: game.example.com
    service: http://127.0.0.1:8090
  - service: http_status:404
```

```bash
cloudflared service install
```

To keep the admin page off the internet as well, put this rule above the one for the game (the order matters):

```yaml
  - hostname: game.example.com
    path: ^/_(/|$)
    service: http_status:404
```

Leave `/api/` open: signing in and saving use it. The rule hides only the page; the admin part of `/api/` is refused by
the game server itself for every request that comes through Cloudflare.

### If you already have a tunnel
Don't install a second `cloudflared`. Add two public hostnames to the tunnel you have, in this order. The machine it runs on
must be able to reach the container:

1. `game.example.com` with the path `^/_(/|$)`, service `http_status:404`: hides the admin page.
2. `game.example.com` without a path, service `http://CONTAINER-IP:8090`: the game.

Requests then reach the game server from that machine's address on your network, not from `127.0.0.1`. That makes no difference:
the server goes by the `Cf-Connecting-Ip` header, which Cloudflare adds to everything from the internet.

## 4. Register the game with the sign-in providers
Use any or all. In each, the return (redirect) address is `https://game.example.com/api/oauth2-redirect`.

| Provider | Where to register |
|---|---|
| Google | [Google Cloud console](https://console.cloud.google.com/apis/credentials): OAuth client ID, type *Web application*. While the app is in *Testing*, only the test users you list can sign in; publish it to open it to everyone. |
| GitHub | [Developer settings](https://github.com/settings/developers): *New OAuth App*. |
| Microsoft | [Entra admin center](https://entra.microsoft.com): *App registrations*, accounts in any directory and personal accounts. Its secret expires, so note the date. |

Then, **from your home network**, open `http://CONTAINER-IP:8090/_/`, sign in as administrator, open the `users`
collection's settings, choose *Options → OAuth2*, add each provider and paste its client ID and secret.
Press *Set provider config*, and then *Save changes* at the bottom: without the second button nothing is stored. The green
*Enabled* beside *OAuth2* is there from the start and doesn't mean that a provider works. To check, open
`https://game.example.com/api/collections/users/auth-methods`: the provider's name must be in the list.
Secrets stay on your server: never put them in this repository.

The administrator can't sign in through the tunnel, only from your network.

## 5. Back up and update
- Back up the whole container in Proxmox, or turn on automatic backups in the admin page under *Settings → Backups*.
- Update the game with `git pull` and then `bash server/setup.sh`. Accounts and saves are kept, and a copy of the data
  is put in `/opt/nusakirana/backups` first.

## What players get
- **Sign in and sign up** are the same button, *Continue with Google* (or GitHub, Microsoft), under *Sign in / Player*. The page goes to the
  provider and comes back by itself.
- **Guest:** plays at once; progress stays in that browser.
- **Signed in:** progress follows them between devices. If two devices went different ways, the copy already on the
  server wins.
- **Sign out** removes the account's copy from that browser once it has uploaded. If it can't upload, the copy stays
  locked until that player signs in again.
- **Delete account** removes the account and online save. A privacy note is at `/privacy.html`.

Players' own progress is computed in their browser, so someone who knows how can edit their save.

## Tests

```bash
PB_BIN=/path/to/pocketbase node --test test/server.test.mjs
PB_BIN=/path/to/pocketbase node test/e2e.mjs      # needs Playwright's Chromium, and a fresh npm run build (about two minutes; add devices or tabs to run one half)
```
