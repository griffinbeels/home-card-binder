# Binder code

Read [the top-level instructions](../AGENTS.md) first. Run npm commands from the repository root. The browser uses ES modules without a build step.

- `server.mjs` serves a fixed list of assets, the invitation, JSON endpoints and live server-sent events. Register new public modules in that list and in [the source packager](../scripts/share.mjs). Keep loopback-only controls separate from the invitation listener. Validate the host, origin and network before writes.
- `network.mjs` picks the address. `wifi-tls.mjs` provides optional local HTTPS. A QR code or link grants edit access. Keep real invitations, saves and certificate files private.
- `collection.mjs` is the only writer. Preserve schema 1 and existing saves. Check card versions, persist atomically, then broadcast. New installations start empty. `public/starting-list.js` powers the preview and first save. It must never overwrite an existing edit.
- `sets.mjs` lists the checklists in release order. `catalog.json` holds Radiance, `sets/<CODE>/catalog.json` holds each other checklist. Use `card.setCode` and `card.code` together. Never reuse a price for a different printing. The `base` flag controls progress. See [the catalog notes](../docs/checklists.md).
- Requests without a set still mean Radiance. Reject a bad or repeated set parameter. A local switch updates that screen alone. Live events carry progress for every checklist and a full state only for subscribers to that set. A reconnect is silent.
- `public/model.js` handles search, prices, pair accounting and Radiance packs. `public/packs.js` handles the four earlier boosters. Fixed products have no pack. `public/set-art.js` holds the header and wrapper emblems. `public/print-art.js` and `public/themes.js` supply the card effects.
- Use `data/binder.json` for legacy Radiance and `data/sets/<CODE>/binder.json` for every other set. Backups include all sets in a schema 2 envelope. Validate the whole file before any restore. Unmarked schema 1 backups are Radiance. Never commit live prices, images or backups.
- `labels.mjs` creates original illustrated labels when local art is absent. Test the label path without private files. Keep authorized artwork in the host’s data folder.
- `public/app.js` owns the shared screen, dialogs, card changes and reconnection. `public/celebrate.js` shows a saved change once per live screen. Initial load and reconnection are quiet. Keep practice pulls and previews read-only.
- `public/sound.js` manages device audio. `public/pack-sound.js` builds a single rising pitch progression per pack. Vary the texture without letting the next primary note fall. Keep the effect clear during skips and fast swipes.
- `public/tilt.js` and `public/gyro.js` handle card lighting and phone movement. Ask for motion access only on a user gesture. Preserve drag, reduced motion, large text and keyboard access.

For a manual test, run a separate loopback server with a fresh temporary `BINDER_DATA` folder and free `BINDER_PORT`. Use `node radiance-binder/server.mjs --test-local` from the root. Test add, remove, undo and reconnect in two windows. Verify a narrow phone and desktop. Run focused tests for the areas changed. Never use the owner’s collection as test data.
