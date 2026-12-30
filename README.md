# Card Binder for Riftbound

Open packs together on your home Wi-Fi. Search by card number and tap **Add**. Everyone with the binder open sees the pull. One computer saves the collection, and each phone can browse a different set.

**[Download ZIP](https://github.com/griffinbeels/home-card-binder/archive/refs/heads/main.zip)** · [Quick start](#start-it-yourself) · [Connect a phone](docs/self-hosting.md#connect-a-phone) · [Docker](docs/self-hosting.md#docker) · [Backups](docs/self-hosting.md#save-a-backup)

## See it in action

https://github.com/user-attachments/assets/a549e43d-0bfc-417f-9982-40c51964251c

The 70-second tour uses illustrated labels, sample cards and made-up prices. **Your binder starts empty and loads card art automatically** for all seven checklists when online. [How pictures load](docs/self-hosting.md#card-images-and-data)

<details>
<summary>Read the walkthrough and see screenshots</summary>

| Time | What happens |
| --- | --- |
| 0:00 | One phone adds #002. Both screens celebrate, and the second phone’s map fills in. |
| 0:04 | Choose **Share** on the computer. Scan the code on the same Wi-Fi. Use **AA** for larger text or switch to list view. |
| 0:12 | Tap the set name to compare progress. Choose Origins and enter `1-10, 15, 27-39` under **Start with a list** to add 24 cards. |
| 0:22 | Back in Radiance, tap a dashed square on the **Binder map**. Use **Missing** to see the gaps. |
| 0:27 | Search for `168` and compare the prints. Check the price and odds, then drag the card in **Full view** to tilt the foil. |
| 0:37 | Tap **Add to binder** on the showcase card. Its celebration appears on both screens. |
| 0:43 | **Set value** shows the current set and the whole binder. **Next pack** estimates the chance of finding a missing base card. |
| 0:49 | Swipe across a practice pack to tear it open. The sound rises as you flip through 14 cards. Practice pulls leave your collection unchanged. |

<p>
  <img src="docs/binder.png" width="31%" alt="All Cards with a mixture of collected cards and cards ready to add.">
  <img src="docs/sets.png" width="31%" alt="A list of sets with the number collected and a progress bar for each.">
  <img src="docs/pack.png" width="31%" alt="A practice booster ready to tear open.">
</p>

</details>

## Start it yourself

**Already have a binder?** [Back up and update your copy](docs/self-hosting.md#update-an-existing-binder) to keep your cards.

For a new binder, [download the ZIP](https://github.com/griffinbeels/home-card-binder/archive/refs/heads/main.zip) and unpack it. Install [Node.js LTS with npm](https://nodejs.org/en/download/). We recommend Node.js 24 or 26 LTS. The minimum is 22.12. Open Terminal or Command Prompt in the folder with `package.json` and run

```sh
npm ci
npm start
```

1. Open [Card Binder](http://127.0.0.1:4867/) on the computer. Keep it awake and leave the terminal open.
2. Tap the set name. If you already own cards, tap **Start with a list** before adding the first card in that set.
3. Tap **Share** and scan the QR code on each iPhone or Android phone. Use the same trusted Wi-Fi. Look for **Synced** on both screens.

**Keep the QR code and link private.** Anyone who can reach the binder with the invitation can edit it. Leave your router ports closed. Tap once on each screen to enable sound.

Press **Ctrl+C** to stop. Next time, run just `npm start` in the same folder. For this computer only, use `npm run start:local`.

The running app contacts Riot’s gallery, OpenRift and a price service. Check [permissions](#before-publishing) before using third-party art. To keep the app offline from the first launch, [use offline mode](docs/self-hosting.md#run-without-downloads).

[Using the binder](radiance-binder/README.md) · [Mac shortcuts and backups](docs/self-hosting.md) · [Card and price sources](docs/checklists.md) · [Help](docs/self-hosting.md#troubleshooting)

## Start with a coding assistant

Open the unpacked folder in your coding assistant and paste this line.

> Read AGENTS.md and start my binder on home Wi-Fi.

## What’s inside

- **Five booster sets** cover Radiance, Vendetta, Unleashed, Spiritforged and Origins. Proving Grounds and a separate promo checklist bring the total to 2,128 entries. Finish the base set at your own pace. Rare variants have their own slots.
- **Automatic artwork** has a direct match for 1,863 entries, including all 1,444 booster prints. Another 265 show a labeled reference from a different printing or language. Tap **Set value → Card images on this computer** to check progress.
- **All Cards** is the starting view. Switch to **Missing** for just the gaps. On the **Binder map**, solid squares are yours. Light squares with dashed edges are missing. Tap any number to inspect the card. **AA** makes text and buttons bigger.
- **Full view** lets you drag a card to see the foil catch the light. [Phone tilt](docs/self-hosting.md#optional-phone-tilt) can use the motion sensor on a supported device.
- **Set value** shows the estimated value of that set and the combined total. When enabled, the host checks for new prices once a day. A card without a quote stays unpriced. **Next pack** shows estimates and their sources.
- **Pack simulator** lets you tear open a practice booster. Swipe through 14 cards as the pitch climbs. Boosted mode favors missing cards and special art. Practice pulls never change the shared collection.

## Why I made it

I wanted opening packs to feel a little more fun, especially when I didn’t have a physical binder to fill. I wanted to see the gaps close and share that moment with someone opening packs beside me.

There was a selfish reason too. I wanted a small project where I could test my design process, try an idea quickly, and see what felt awkward on a real phone. The [prompt history](docs/prompts.md) shows how it grew, including the rough edges and a long request I dictated. I hope it helps someone else make something they enjoy.

## Improve the binder

After `npm ci`, run `npm run preview` to try changes with a temporary collection. Run `npm run verify` to check the app and the files you’ll share. The [contributor guide](CONTRIBUTING.md) explains where to change a card, add a set and test two screens together.

## Before publishing

This is a **noncommercial, source-available** educational project for local use. The [license](LICENSE) covers the contributors’ original work. Keep the license with your copy. Commercial use is prohibited.

Card Binder was created under Riot Games’ “Legal Jibber Jabber” policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.

[Riot’s digital tools policy](https://developer.riotgames.com/docs/riftbound) lists card libraries as an example use. It requires a written license or a valid app-specific key with Riot API integration, and restricts asset sources. The public gallery and OpenRift previews here are separate from Riot’s approved developer API. This project includes no key, license from Riot or approval. Review [Riot’s fan project rules](https://www.riotgames.com/en/legal) and obtain the permissions you need. Private or noncommercial use alone does not establish approval.

This product uses TCGplayer data but is not endorsed or certified by TCGplayer. See [third-party terms and sources](docs/checklists.md#credits-and-terms). The source archive excludes scans, official logos, downloaded prices, credentials and saved collections.
