# Host a shared binder

Run one copy on one computer. Each phone joins that copy. Choose Node.js or Docker. They store cards in different places.

[Phones](#connect-a-phone) · [Docker](#docker) · [Backups](#save-a-backup) · [Updates](#update-an-existing-binder) · [Offline](#run-without-downloads) · [Phone tilt](#optional-phone-tilt) · [Help](#troubleshooting)

## Start with Node.js

1. Unpack the ZIP or clone the source. Open Terminal or Command Prompt in the extracted folder containing `package.json`.
2. Install [Node.js LTS](https://nodejs.org/en/download/) with npm. We recommend 24 or 26 LTS. Check `node --version` for at least 22.12. Run [`npm ci`](https://docs.npmjs.com/cli/v11/commands/npm-ci/) to install the locked dependency. You need internet for the first install.
3. Run `npm start` and open [the binder](http://127.0.0.1:4867/) on this computer. The first run creates a private `radiance-binder/data/` folder.
4. Leave the computer awake. Stop the server with **Ctrl+C**. Run `npm start` again to open the same binder later.

For this computer only, use `npm run start:local` in step 3. Stop the running server before switching modes.

**Mac shortcut.** After installing Node.js, double-click **Open Binder.command**. It installs the dependency if needed and starts the binder in the background. **Stop Binder.command** stops it. If macOS blocks the shortcut, use the terminal steps above. Both use the same data folder.

## Connect a phone

1. Connect both devices to a trusted home Wi-Fi network. Guest networks may keep devices apart.
2. On the computer, tap **Share** at the top right. Narrow screens show a QR icon.
3. Scan the first code with the camera on each iPhone or Android phone. Open the link and bookmark it. **Synced** means the phone is connected.
4. Tap the set name and choose a checklist. Each screen can work on a different set. Keep the page open on both phones to celebrate together. Tap the page once to enable sound on each device. After sleep, the page catches up quietly.

**Keep the invitation private.** Anyone who can reach the server with this link can edit the collection. The ordinary link uses HTTP. Use a trusted network. Leave router ports closed. You need no public domain.

The computer link uses `127.0.0.1`. On a phone, that address points to the phone itself. Use the entire QR link. The Wi-Fi address alone will fail.

### Pick a network

The native server chooses one private IPv4 address and also listens on loopback. When it cannot choose, it stays local. To select an address, look up this computer’s private IPv4 address in Wi-Fi settings. Replace the example address below with yours.

On macOS or Linux, run

```sh
BINDER_ADDRESS=192.168.1.24 npm start
```

On Windows, open **Command Prompt** in the project folder and run

```bat
set BINDER_ADDRESS=192.168.1.24
npm start
```

Native Node reads settings from the terminal. Compose can also read a local [`.env` file](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/).

| Variable | Default | What it does |
| --- | --- | --- |
| `BINDER_ADDRESS` | Automatic in Node, local only in Docker | Pick a private IPv4 address. `127.0.0.1` keeps native Node local. |
| `BINDER_PORT` | `4867` | Change the host and phone port if another app uses it. Include the new port in the computer link. |
| `BINDER_DATA` | `radiance-binder/data/` | Native Node only. Use an absolute private folder. Never run two servers on one folder. |
| `BINDER_OFFLINE` | `0` | Set to `1` to skip all art and price downloads. Saved images and prices still work. |
| `BINDER_ART` | `auto` | `auto` saves gallery images in the background. `visible` loads only images requested by the app. `gallery` downloads only from Riot’s gallery. `off` stops image downloads. [Details](#card-images-and-data) |
| `BINDER_MOTION` | `1` | Native Node only. Set to `0` to skip local HTTPS for phone tilt. |
| `BINDER_MOTION_PORT` | `4877` | Native Node only. Use a different port from `BINDER_PORT`. |

## Run without downloads

You can use the binder over Wi-Fi without internet access. First install the dependency with `npm ci`. For a new collection, offline mode shows illustrated labels until you supply pictures or enable downloads. Saved pictures and prices still work.

On macOS or Linux, run

```sh
BINDER_OFFLINE=1 npm start
```

On Windows, open Command Prompt and run

```bat
set BINDER_OFFLINE=1
npm start
```

For a normal online start, stop the server, open a new terminal and run `npm start`. The native app reads terminal settings. Only Docker Compose loads a local `.env` file automatically. For Docker, put `BINDER_OFFLINE=1` in that file and use your usual Compose startup command.

## Docker

Use a current Docker Engine with Docker Compose. Start in the folder with `compose.yaml`. By default, the [host port is on loopback](https://docs.docker.com/engine/network/port-publishing/).

```sh
docker compose up -d --build
```

Open [the binder on this computer](http://127.0.0.1:4867/). To check the server, run `docker compose logs --tail 20 binder`.

**To add phones**, put a line like `BINDER_ADDRESS=192.168.1.24` in a private `.env` file next to `compose.yaml`. Substitute the actual Wi-Fi address of this computer. Then run

```sh
docker compose -f compose.yaml -f compose.wifi.yaml up -d --build
```

The [second Compose file](https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/) adds a separate invitation port on that address. The host entry stays on loopback. Check the bindings with `docker compose -f compose.yaml -f compose.wifi.yaml ps`. Open **Share** on the computer and scan the code. In Docker, drag to tilt. The optional motion link is available in native Node.

Stop with `docker compose down`. The [named volume](https://docs.docker.com/engine/storage/volumes/) keeps the cards. Avoid [`down -v`](https://docs.docker.com/reference/cli/docker/compose/down/), which deletes volumes. Use the same project folder and project name on restart. Changing the project name can select a different volume.

## Save a backup

On the host computer, open **Set value → Back up all sets**. Store `binder-all.json` privately. It contains card finishes, pair choices and recent edits. It leaves out the invite, certificates, images and price cache. The server also keeps the prior edit for each set as `binder.json.previous`. Radiance uses the original data folder. All other sets use `data/sets/<code>/`. The `radiance-binder` folder keeps its original name so earlier saves and invitations still work.

## Update an existing binder

First [save a backup](#save-a-backup). Stop the current server and keep the old files until you see the right counts in the updated app. Avoid editing cards from an old tab during the update.

### If you downloaded a ZIP

1. Unpack the new ZIP in a separate folder. Keep your old folder.
2. Copy the whole private `radiance-binder/data/` folder from the old copy into `radiance-binder/` in the new one. Do this before starting it. If you use `BINDER_DATA`, point the new copy at that same folder instead. The data folder includes the invitation and saved pictures.
3. In the new top folder, run `npm ci` and `npm start`. Open the [computer link](http://127.0.0.1:4867/) and compare the set counts. Refresh the phones.

If you have custom scans from an older version in `radiance-binder/public/cards/`, keep them private. You can copy them to [the local art folder](#use-your-own-scan) on the same computer.

### If you cloned the repository

With a clean checkout on `main`, keep the data folder in place. Run [`git pull --ff-only`](https://git-scm.com/docs/git-pull), then `npm ci` and `npm start`. If Git reports local changes or a conflict, keep your work and review the changes first.

### If you use Docker

Keep the same [Compose project name](https://docs.docker.com/compose/how-tos/project-name/) and private `.env` file so you reuse the same volume and network settings. Update the source, then rerun the same [Compose command](#docker) with `--build`. For phone sharing use both Compose files. If the binder opens empty, stop and check the project name before adding cards.

## Restore or move a collection

To move to a new computer, install the project there. Transfer the private JSON backup, restore it on the new host and scan its new QR code. A full backup restores all included checklists. An older Radiance backup restores only Radiance. Each untouched set on a fresh host still offers **Start with a list**.

### Restore with Node.js

Stop the server first. Use the same `BINDER_DATA` folder as before. From the project root, check the backup with its full path.

```sh
node radiance-binder/restore.mjs "/path/to/binder-all.json"
```

Check every set listed. The tool validates them all before writing a save. To replace this computer’s collection, run the same command with `--apply` at the end. If there is a current collection, the tool saves a copy as `binder.json.before-restore-…` in the data folder. Start the binder and refresh both phones.

### Restore with Docker

Save the current collection first. From the project root, run the following commands. For the second command, put the full path to your backup before `:/tmp/restore.json:ro`.

```sh
docker compose stop binder
docker compose run --rm --no-deps -v "/path/to/binder-all.json:/tmp/restore.json:ro" binder node radiance-binder/restore.mjs /tmp/restore.json
```

Check the count. To replace the collection in this volume, run the second command again with `--apply` at the very end. The tool keeps a separate copy of the prior save. Run the same `up` command you used before and check the cards.

**Change an invitation.** With native Node, stop the server and move `link.txt` out of the data folder. Restart and scan the new code. The old link stops working.

## Optional phone tilt

Dragging, zoom and **Sweep light** work without setup. Motion sensors may require [a secure connection and a tap to grant access](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static).

Native Node can create a local HTTPS link when it has a Wi-Fi address and a compatible `/usr/bin/openssl`. If **Share → Optional phone tilt setup** offers a certificate, follow the steps there. The app never changes your device’s trust settings.

Installing a trusted certificate changes a device-wide setting. Only consider it for your own computer. Transfer `Radiance.cer` directly from the host and check the fingerprint against the computer. Leave private keys on the host. Read [Apple’s instructions](https://support.apple.com/en-us/102390) or [Google’s phone instructions](https://support.google.com/pixelphone/answer/2844832?hl=en). Remove the certificate when you stop using it.

Scan the second QR code. Open a card and tap **Phone tilt**. If you see a certificate warning or cannot enable motion, return to the ordinary link and drag. Tilt readings stay on the phone. If the address changes or the 180-day server certificate expires, restart and repeat setup with the new certificate.

## Card images and data

### Get pictures automatically

Open the app with internet access. You can search, add cards or switch sets right away. The host gives priority to the card you open. All phones share one cache on the host.

1. On first open, the host saves 1,408 pictures from [Riot’s public gallery](https://playriftbound.com/en-us/card-gallery/). Allow about 150 MB for the gallery and several minutes for the first download. Leave the server running. If you stop, open the binder again to continue.
2. [OpenRift previews](https://openrift.app/developers) for additional prints load as needed. This includes cards near the screen, practice pulls, previews and live celebrations. The binder skips these images during the background download. Open the extra prints you want before going offline.
3. Tap **Set value → Card images on this computer** for the saved count and download progress. A slow or missing picture shows a binder label. A picture marked **Reference image** shows a different printing or language. The name, number, price and ownership still refer to your chosen slot.

The pictures live in `art-cache/` under the host’s data folder, or the same folder in Docker’s named volume. A collection backup contains no art. Keep your data folder when updating. A new host can fetch the pictures again.

### What goes online

The host requests public image IDs and price groups. Providers can see the host’s public IP address and which images it requests. The app sends no binder link, saved collection, search text or list of missing cards. Browsers get the pictures from the host.

`BINDER_ART=visible` skips the background gallery download. `BINDER_ART=gallery` skips requests to OpenRift. `BINDER_ART=off` keeps saved pictures and allows price checks. `BINDER_OFFLINE=1` takes priority over all three and disables both downloads. These settings apply to the running app. Installing Node packages or building a new Docker image may still need internet access. See [source notes](checklists.md#card-art) and [permissions](#before-sharing-source).

### Use your own scan

Optional local WebP files take priority over every automatic source. If you have permission to use your own images, place them in the data folder. Use the internal `code` field in the matching catalog. The table gives example paths for a native installation.

| Checklist | Catalog under `radiance-binder/` | Example image under `radiance-binder/data/` |
| --- | --- | --- |
| Radiance | `catalog.json` | `art/042a.webp` |
| Origins | `sets/OGN/catalog.json` | `sets/OGN/art/001.webp` |
| Spiritforged | `sets/SFD/catalog.json` | `sets/SFD/art/207.webp` |

Use a lowercase `s` in place of the star for signed cards, such as `168s.webp`. Keep suffixes like `015-P2.webp` so distinct prints stay separate. Files marked `turned` in the catalog and Radiance #184 expect an image rotated a quarter turn counterclockwise. A `wide` image is already horizontal. See [all set codes](checklists.md).

Restart the host and refresh the page. Anyone with the invitation can see the images. Keep them out of Git.

### Prices

The host requests public price lists from [TCGCSV](https://tcgcsv.com/docs) when you open a set and keeps them in private market files. The first update can take a few seconds. Cards without saved prices show **No price**. Read the [source and usage notes](checklists.md#credits-and-terms) before using third-party data.

## Troubleshooting

| What you see | What to do |
| --- | --- |
| The computer link fails | Look for a terminal error. Check that the server is running and the port matches. |
| Only this computer can connect | Check the Wi-Fi address. Use [Pick a network](#pick-a-network) or the second Compose file. |
| A phone cannot connect | Scan the current QR. Check that both devices use the same private network. If prompted, allow the app on private networks only. |
| The phone says Offline | Wake the computer. Check Wi-Fi and tap **Retry**. Edits pause until it reconnects. |
| No sound | Tap the speaker button. Browser permissions and the phone’s silent settings may affect playback. |
| Only binder labels appear | Check the host’s internet access and the two download settings. Tap **Set value → Card images on this computer**. If saving is paused, check free space and access to `art-cache/`. Restart the host and refresh the page. |
| A different collection opens | Check the data folder or Compose project. Keep each copy until you find the right one. |
| A save will not open | Keep the original. Check a copy of `binder.json.previous` and follow the backup steps. |

## Before sharing source

1. Read [Riot’s digital tools policy](https://developer.riotgames.com/docs/riftbound) and [fan project rules](https://www.riotgames.com/en/legal). Obtain the required license or app-specific API approval and integration. Confirm the catalog, art and data are permitted for the intended use. Riot restricts Riftbound assets to those supplied by its API. A fan notice alone does not provide permission.
2. Keep the [noncommercial license](../LICENSE) with your changes. Check rights to third-party data and media separately. Preserve the [Barlow license](../radiance-binder/public/barlow-LICENSE.txt).
3. Follow the [contributor checks](../CONTRIBUTING.md#check-your-changes) and run `npm run verify`. Review the staged diff, commit names and emails, history and [all media](../CONTRIBUTING.md#share-a-screenshot-or-video). The checker flags unexpected files, common private paths, email addresses and invitation links. It cannot inspect a video, check past commits, verify rights or find every secret.
4. Run `npm run bundle` with Git installed. The script creates `dist/home-card-binder.zip` from a fixed list. It leaves your Git index alone. Unpack it into a clean folder to review what you would share. Never upload your working folder, invite, QR codes or TLS files.
