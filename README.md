# Dota Hero Hunt

The source code for [dotaherohunt.com](https://dotaherohunt.com).

## Project Setup

You need **Node.js 22+** and `npm` installed. Clone this repository and run:

```bash
npm install
```

Create a `.env` file in the project root:

```bash
VITE_CDN_URL=https://cdn.dotaherohunt.com/
VITE_PEER_JS_HOST=localhost
VITE_PEER_JS_PATH=/myapp
VITE_PEER_JS_PORT=9000

# Optional: enable dev cheats in development mode
VITE_DEV_CHEATS=True
```

Start the Vite development server:

```bash
npm run dev
```

## Available Scripts

- `npm run dev` / `npm start` — start the Vite dev server
- `npm run build` — type-check with TypeScript and build production assets to `dist/` (including `dist/attributions.txt`, sourcemaps, and the Workbox service worker)
- `npm run preview` — preview the production `dist/` bundle locally
- `npm test` — run Vitest unit and component tests
- `npm run check` — run Biome linting, formatting, and import sorting checks
- `npm run check:fix` — auto-fix Biome diagnostics

## Running the backend

You will also need to run a local instance of PeerJS when developing multiplayer.

### Option 1: Native (with Node.js)

```bash
npm install peer -g
peerjs --port 9000 --key peerjs --path /myapp
```

### Option 2: Docker

```bash
docker run -p 9000:9000 peerjs/peerjs-server
```

## License

Dota Hero Hunt is licensed under the GNU Affero General Public License. See `NOTICE` and `LICENSE.md` in the root of this repository.

## Contact

You can reach me at <hello@michaelsong.me>.

## Deployment

Cloudflare Pages builds the app with `npm run build` and publishes the `dist/` output directory. Configure `VITE_CDN_URL`, `VITE_PEER_JS_HOST`, `VITE_PEER_JS_PATH`, and `VITE_PEER_JS_PORT` in Cloudflare Pages environment settings.

```bash
npm version 1.0.0 -m "Bump version to %s"
```
