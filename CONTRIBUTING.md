# Improve Card Binder

For a collection you want to keep, follow the [setup guide](README.md#start-it-yourself). To try changes, use a disposable binder.

## Try it on two screens

Install [Node.js LTS](https://nodejs.org/en/download/) with npm. From the folder with `package.json`, run

```sh
npm ci
npm run preview
```

Open [the preview](http://127.0.0.1:4870/) in two tabs. The status says **Preview**. It runs on this computer only, ignores `BINDER_DATA` and uses illustrated labels with no price downloads. If you set `BINDER_PORT`, use the address printed in the terminal.

1. In the first tab, choose **Start with a list**. Enter `1–3`, check the count and save.
2. Open card 4 in the other tab. Add it. Both tabs should show four base cards. Choose **Undo**. Both should show three.
3. Switch one tab to Origins. The first three cards should still be in Radiance. Open a practice pack and check that neither count changes.

Refresh for browser edits. Restart after changing the server or a catalog. **Ctrl+C deletes the preview collection.** To test a restart with saved data, use a separate [test data folder](radiance-binder/AGENTS.md#testing-restarts).

## Share a screenshot or video

Use the two-tab preview above with invented numbers. Capture only the app. Keep the address bar, **Share** dialog, QR codes, file picker and desktop out of the recording. Record only the app’s sound or mute it.

The [README walkthrough](README.md#see-it-in-action) uses the app’s illustrated labels and sample prices. A normal preview has no price downloads. To check a recording, play it through with sound and review the file details before uploading. An attachment to a public GitHub repository is [public as soon as it uploads](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/attaching-files).

## Where to make a change

No frontend build is needed. File names below are relative to [`radiance-binder/`](radiance-binder/).

| Goal | Start here |
| --- | --- |
| Search, totals or a starting list | [`public/model.js`](radiance-binder/public/model.js) and [`public/starting-list.js`](radiance-binder/public/starting-list.js) |
| Change a screen or label | [`public/app.js`](radiance-binder/public/app.js), `public/index.html` and `public/binder.css` |
| Save a pull or fix sync | [`server.mjs`](radiance-binder/server.mjs) routes requests. [`collection.mjs`](radiance-binder/collection.mjs) validates and saves each edit. |
| Change a price or image source | [`market.mjs`](radiance-binder/market.mjs), [`artwork.mjs`](radiance-binder/artwork.mjs) and [source notes](docs/checklists.md) |
| Change practice packs or effects | `public/simulator.js`, `public/tear.js`, `public/pack-sound.js`, `public/celebrate.js` and `public/tilt.js` |
| Change Wi-Fi or restore behavior | `network.mjs`, `control.mjs`, `wifi-tls.mjs` and `restore.mjs` |

**How a tap reaches the other phone.** The browser sends the set code, card code, finish and last known card version. The host saves the edit before sending a live event. A second screen can show the pull without switching sets. A reconnect loads the current state quietly. Keep practice pulls out of this path.

## Fix a print or add a set

1. Check the [catalog sources](docs/checklists.md) and cite the print you are fixing. Use `catalog.json` for Radiance or `sets/<CODE>/catalog.json` for another set. Each file has `cards` and `pairs` arrays in binder order.
2. Keep the set code and internal card `code` stable. Use `printedCode` for the number on the card. Old saves include removed cards in their history. Removing a code, a pair ID or a finish can make an old save unreadable. Provide a tested migration for such a change.
3. Check `base` for progress and `booster` for pack eligibility. The first entry in `finishes` is the default for **Add**. Use a unique product ID for the exact print or leave it unpriced. Link both token faces to their pair. See [a working example](radiance-binder/sets/VEN/catalog.json).
4. For a new set, register the name, release date, base count, price groups and kind in [`sets.mjs`](radiance-binder/sets.mjs), newest first. Add a crest to `public/set-art.js`. Add sourced booster odds to `public/packs.js`. Radiance has its original pack model in `public/model.js`. Fixed sets have no practice pack.
5. Give each card one [image record](radiance-binder/AGENTS.md#card-images). Check special effects in `public/print-art.js` and `public/themes.js`. Update [the checklist totals](docs/checklists.md) and the reviewed expectations in `tests/sets.test.mjs` and `tests/artwork.test.mjs`.

## Check your changes

For a small edit, start with a focused test such as `node --test radiance-binder/tests/sets.test.mjs`. Try the changed flow in the preview at phone and desktop sizes. For header changes, add `1–135` to an empty Radiance preview. At phone and tablet widths, tap **AA** and check that each number stays on one line.

- **New browser file** — add its relative path to [`web-files.mjs`](radiance-binder/web-files.mjs). Only list files every visitor may read.
- **New server file, test or guide** — update [`scripts/share.mjs`](scripts/share.mjs). Catalog paths come from the set registry.
- **Changed runtime files** — run `npm run update:docker` when adding, renaming or removing files. Review the generated `.dockerignore`.

In a Git checkout, review and stage new public files by name. Run `npm run verify`. It checks the logic, starts isolated servers to exercise the app, then checks the release file list. The tests need no internet after installation.

Before sharing, review `git diff --cached`, the [license](LICENSE) and the [release checklist](docs/self-hosting.md#before-sharing-source). Never attach a real backup, invitation, QR code, certificate or private screenshot to an issue. Report the set code, card number, browser, steps and what you expected instead.
