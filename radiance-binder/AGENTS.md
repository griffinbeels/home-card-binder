# Binder code

Read [the top-level instructions](../AGENTS.md) first. Run npm commands from the repository root. The browser uses ES modules without a build step.

- `server.mjs` serves a fixed list of assets, the invitation, JSON endpoints and live server-sent events. Register new browser paths once in [web-files.mjs](web-files.mjs). Keep server-only files in [the source packager](../scripts/share.mjs). Run `npm run update:docker` after a runtime path changes. Keep loopback-only controls separate from the invitation listener. Validate the host, origin and network before writes.
- `network.mjs` picks the address. `wifi-tls.mjs` provides optional local HTTPS. A QR code or link grants edit access. Keep real invitations, saves and certificate files private.
- `collection.mjs` is the only writer. Preserve schema 1 and existing saves. Check card versions, persist atomically, then broadcast. New installations start empty. `public/starting-list.js` powers the preview and first save. It must never overwrite an existing edit.
- `sets.mjs` lists the checklists in release order. `catalog.json` holds Radiance, `sets/<CODE>/catalog.json` holds each other checklist. Use `card.setCode` and `card.code` together. Never reuse a price for a different printing. The `base` flag controls progress. See [the catalog notes](../docs/checklists.md).
- Requests without a set still mean Radiance. Reject a bad or repeated set parameter. A local switch updates that screen alone. Live events carry progress for every checklist and a full state only for subscribers to that set. A reconnect is silent.
- `public/model.js` handles search, prices, pair accounting and Radiance packs. `public/packs.js` handles the four earlier boosters. Fixed products have no pack. `public/set-art.js` holds the header and wrapper emblems. `public/print-art.js` and `public/themes.js` supply the card effects.
- Use `data/binder.json` for legacy Radiance and `data/sets/<CODE>/binder.json` for every other set. Backups include all sets in a schema 2 envelope. Validate the whole file before any restore. Unmarked schema 1 backups are Radiance. Never commit live prices, images or backups.

## Card images

- `artwork.mjs` serves known image IDs through the local host. Manual images win. Keep the private `art-cache/` out of Git and Docker. Never bulk fetch OpenRift images. `labels.mjs` provides the fallback for a slow network or missing picture. Check both the automatic and offline paths. Test a sleeping screen and a filtered-out card during a slow request.
- `npm run update:gallery` is for maintainers. It refreshes Riot’s public identifiers only. Review `gallery-images.json`, `print-images.json` and `reference-images.json` for overlaps after any gallery or checklist update. Each key uses both the set and the internal code. A reference can only point to the same card and must be identified on screen. Run `node --test radiance-binder/tests/artwork.test.mjs` and update the counts in the documentation.

## Browser behavior

- `public/app.js` owns the shared screen, dialogs, card changes and reconnection. `public/celebrate.js` shows a saved change once per live screen. Initial load and reconnection are quiet. Keep practice pulls and previews read-only.
- `public/sound.js` manages device audio. `public/pack-sound.js` builds a single rising pitch progression per pack. Vary the texture without letting the next primary note fall. Keep the effect clear during skips and fast swipes.
- `public/tilt.js` and `public/gyro.js` handle card lighting and phone movement. Ask for motion access only on a user gesture. Preserve drag, reduced motion, large text and keyboard access.

Run `npm run preview` from the repository root to test changes in a disposable collection on this computer. Check add, remove, undo and reconnect in two windows. Verify a narrow phone and desktop. Run focused tests for the changed areas. Never use the owner’s collection as test data.

## Testing restarts

For a test across restarts, set `BINDER_DATA` to a new, empty temporary folder using its absolute path and set `BINDER_PORT` to an unused port. Run `node radiance-binder/server.mjs --test-local` from the root. Reuse only that test folder on restart. This mode disables downloads. Use `npm run smoke` to run the automated version.

For a [backup and restore](../docs/self-hosting.md#restore-or-move-a-collection) test, stop the temporary server first. Keep `BINDER_DATA` set to the same test folder in the restore shell. Check the preview before `--apply`. Confirm an untouched set still offers **Start with a list** and a previously edited set refuses a second starting list.
