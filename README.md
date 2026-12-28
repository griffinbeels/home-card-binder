# Card Binder

Open Riftbound packs together, even if you don’t have a physical binder. Search by number, tap **Add**, and everyone with the binder open sees the pull. One computer saves the collection. Each phone can browse a different set on your home Wi-Fi.

<p>
  <img src="docs/binder.png" width="31%" alt="All Cards with a mixture of collected cards and cards ready to add.">
  <img src="docs/sets.png" width="31%" alt="A list of sets with the number collected and a progress bar for each.">
  <img src="docs/pack.png" width="31%" alt="A practice booster ready to tear open.">
</p>

*The pictures use sample cards, progress and prices. Yours starts empty. The download uses original illustrated labels. You can [add authorized artwork locally](docs/self-hosting.md#card-images-and-data).*

## Start with a coding assistant

Download the repository, open its folder in your coding assistant, and paste this line.

> Read AGENTS.md and start my binder on home Wi-Fi.

## Start it yourself

Install [Node.js 24 LTS](https://nodejs.org/en/about/previous-releases). In the folder containing `package.json`, run

```sh
npm ci
npm start
```

1. Open [Card Binder](http://127.0.0.1:4867/) on the computer. Keep it awake and leave the terminal open.
2. Tap the set name. Pick a set, then add a card or tap **Start with a list**.
3. Tap **Share** and scan the QR code on each phone. Everyone needs to be on the same trusted Wi-Fi.

Anyone on the network with the invitation can edit the collection. Keep the code private. Press **Ctrl+C** to stop. Run `npm start` to come back to the same cards. Use `npm run start:local` for just this computer.

[Docker, Mac shortcuts and backups](docs/self-hosting.md) · [Using the binder](radiance-binder/README.md) · [Prompts](docs/prompts.md) · [Card and price sources](docs/checklists.md)

## What’s inside

- **Five booster sets** cover Radiance, Vendetta, Unleashed, Spiritforged and Origins. Proving Grounds and a separate promo checklist bring the total to 2,128 entries. Finish the base set at your own pace. Rare variants have their own slots.
- **All Cards** is the starting view. Switch to **Missing** for just the gaps. On the **Binder map**, solid squares are yours. Light squares with dashed edges are missing. Tap any number to inspect the card. **AA** makes text and buttons bigger.
- **Set value** shows the estimated value of that set and the combined total. When enabled, the host checks for new prices once a day. A card without a quote stays unpriced. **Next pack** shows estimates and their sources.
- **Pack simulator** lets you tear open a practice booster. Swipe through 14 cards as the pitch climbs. Boosted mode favors missing cards and special art. Practice pulls never change the shared collection.

## Why I made it

I wanted opening packs to feel a little more fun, especially when I didn’t have a physical binder to fill. I wanted to see the gaps close and share that moment with someone opening packs beside me.

There was a selfish reason too. I wanted a small project where I could test my design process, try an idea quickly, and see what felt awkward on a real phone. The [prompt history](docs/prompts.md) shows how it grew, including the rough edges and the last request I dictated. I hope it helps someone else make something they enjoy.

## Before publishing

This is a **noncommercial, source-available** educational project for local use. The [license](LICENSE) covers the contributors’ original work. Keep the license with your copy. Commercial use is prohibited.

Card Binder was created under Riot Games’ “Legal Jibber Jabber” policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.

[Riot’s digital tools policy](https://developer.riotgames.com/docs/riftbound) lists card libraries as an allowed use and separately requires a written license or an approved app-specific API key with Riot API integration. This project provides neither. Review [Riot’s fan project rules](https://www.riotgames.com/en/legal) and obtain the permissions you need. Private or noncommercial use alone does not establish approval.

This product uses TCGplayer data but is not endorsed or certified by TCGplayer. See [third-party terms and sources](docs/checklists.md#credits-and-terms). The source archive excludes scans, official logos, downloaded prices, credentials and saved collections.
