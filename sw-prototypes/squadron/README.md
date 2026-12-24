# Dad’s Squadron

The online Academy uses a same-origin Worker and a D1 database bound as `DB`. Serve the game files from `sw-prototypes/forge` as client assets. The server entry is `worker.mjs`. Package the ordered `drizzle` directory and journal at the root of the deployment archive alongside the hosting manifest and the Worker build. The SQLite migration runs before requests are served.

## Pairing and privacy

Open `#squadron` in the parent browser. The invite fragment carries the content key and a single-use pairing secret. Keep that URL private. A recipient who accepts it first can receive the next transmission. Each browser stores its own role credential and the shared content key locally. Losing browser storage requires a new pairing. Never log the fragment, request body or credentials.

The Worker stores credential digests, one encrypted packet per pair and a completion flag. The parent can see whether a mission has been completed. There is no background push service. While the game is open, the paired pilot browser checks periodically for a pending mission. A new mission replaces the previous packet after confirmation. Successful collection clears the packet, and Disconnect deletes the pair. A disconnected browser may retain previously downloaded game progress. The offline build has no remote inbox.

## Checks

From the repository root run `node --test tests/ceremony.test.js tests/canyon.test.js tests/squadron.test.mjs` using Node 24. Browser checks should use separate parent and pilot storage, with a clean test pair. Verify one-time acceptance, encrypted delivery, ship and credit collection, parent confirmation and disconnection.
