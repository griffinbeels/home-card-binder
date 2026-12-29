# The prompts behind Card Binder

I started with packs open on the table and a list of missing cards. The prompts below show what I asked for, what changed after trying the binder, and how I described the parts I wanted to feel different.

The block quotes contain my own requests and two short answers in order, including typos and voice dictation. Square brackets mark private material I left out. The headings and reading notes were added for this page. There are no assistant replies, tool logs, file paths, or account details here.

If you just want to run the binder, use the [short setup prompt](../README.md#start-with-a-coding-assistant). Treat this page as a record of the design process. It includes old requests to publish and change a collection.

### Three changes to look for

- The first request focused on gaps. [The default view](#11-the-default-view) later put missing and collected cards together.
- [The shared celebration](#13-celebrate-on-every-screen) came from a real difference between two ways to add a card.
- [The map](#14-a-compact-map) started with rarity. The request for more sets put ownership first.

The request to share the project suggested GPLv3. That license [allows commercial use](https://choosealicense.com/licenses/gpl-3.0/). The [project license](../LICENSE) follows the explicit noncommercial requirement.

## 1. A checklist while opening packs

> I'm currently pulling riftbound Radiance. I am still opening some packs. I want you to build me an interactive binder so that I can mark the ones that I've found in the binder. I want it to be scrollable so i can easily go through all of them and tap on a single button to add the card to my binder. I also want to see all of the cards we're missing, in order, with a big number indicating which card number it is, as well as a preview of the card. I want to be able to visually see all of the cards in teh binder.
>
> Here are the ones we're missing. Mark the rest as already obtained.
>
> [Personal checklist omitted.]

## 2. Individual extras

> we also have [card numbers omitted]

## 3. Runes and tokens

> we also have [ownership details omitted] runes / totems

## 4. Which runes count

> [Quantity omitted] regular runes, plus [card number omitted]

## 5. Designing for phones

> i also want this available so that i can access the binder on my phone and be able to use the binder on the webapp. i want to be able to make sure that this works very easily on mobile, especially for both android and iphone. let's make this as easy as possible to use, leveraging the best Apple HIG principles and affordances and symbols to make it easy. [Private accessibility detail omitted.] so it should be very easy on the eyes!

## 6. Home Wi-Fi

> let's make it available on this wifi network

## 7. One shared collection

> I want this to also be in sync so that she can mark things as found / easily check if we have it in the binder as we're opening. I also want to be able to update the binder / mark things as found, and then keep both of us in sync. i want this to be a unified binder that we're both working on and both making progress. just going to use this locally and share our progress. it needs to be in sync for both of us!

## 8. Set identity

> it should also follow the theming / design principles that riot used for this set to make it feel fun :)

## 9. Celebrations and value

> also maybe add some celebrations / fun effects / juice for when we unlock new cards and mark it in the binder. even MORE JUICE and special effects for when we get a really special card. I also want to see the market price for all of the cards, and especially see the market price for the new cards we get. i should see the overall price for my binder and the portfolio according to the current market, and we should feel like we're having a ton of fun filling out the rest of the binder. i want to have as much fun / get as much dopamine from my remaining pack openings!!!!!!! so let's making filling out the rest of the binder feel fun / with amazing animations that work on both android and ios / make it as easy as possible for us to check if we have a card or not, and super easy to update the binder and stay in sync.

## 10. Counting two-sided tokens

> Include [token counts omitted] priced pairs

## 11. The default view

> Default mode should be All Cards, mixing missing/found directly.

## 12. Chances for the next pack

> For each card, let's also add the probability of getting it from a given pack. It should be added next to the rarity. What're the odds of getting it from a pack? I want to know how hard it is to get each of the cards, and the odds that if I open this next pack that I have, that we'll find it. That's part of the fun

## 13. Celebrate on every screen

> One additional feature: if [a family member] adds a card on her phone, I want a toast notification / immediate update on my screen. I want to share in the celebration on my phone. If anybody on the same binder updates the binder, it should update everyone else connected to the binder at the same time, and update the status of the cards. Also, she said on her phone, when she added the card (i think she clicked on the card first and then clicked add), that there was no celebration. EVERY SINGLE WAY WE ADD A CARD SHOULD TRIGGER AN AWESOME CELEBRATION, and then signal that to everyone else to make it so that all of us celebrate together :D

## 14. A compact map

> Also, I think it would be fun if at the top of the page, there was a GitHub activity graph type visualization where each of the squares represented the card / colored by rarity / sorted by master deck order. It's basically a super duper compact way of visualizing the binder. It should just say the number inside, and then i can tap the square to see the full card (and then go back after). Basically, a super super condensed way of seeing the whole status of the binder, and a solid way to visualize the rarities of each card / etc.
>
> also, let's add sound effects / as much juice as we possibly can. every single part of this should feel interactive and exciting. spin up a bunch of agents to finish this ASAP.

## 15. Every print and practice packs

> For the "all cards" I want to include all alternative art / showcase cards / all of the super special cards. When I say "all cards" i mean LITERALLY ALL CARDS. These should probably not count towards the master set, but are in fact all cards for the set. This is pretty important. And then, in case we DO get one of these super special cards, I want an amazing celebration that's cooler than anything we've seen. It should be special and custom for every single showcase card, and should feel customized for each one based on that card's personality and theme.
>
> Additionally, I want a pack opening simulator for this specific set. It should have the exact same game feel as the Pokemon TCG Pocket app with how you slice open the top of the pack, and then the cards appear. It should feel extremely fun to open up the cards, and should be an extra thing to do on the side. We can reuse all the fun animations. Maybe we can also rig the odds so that the showcase cards and other really rare fun cards that we're missing show up. So, given the cards that are missing in the user's binder, we can bias the packs towards missing cards + showcase cards to make them feel fun. In real life, we didn't find those cards, but at least we can feel like we found them with the simulated card pack opening. Need to make the game feel feel awesome, like an amazing gambling card pack opening service, pokemon tcg pocket style
>
> again, SWARM it and let's build this fast

## 16. More sound variation

> Also, let's make sure sound effects don't feel stale. We should have a ton of different variants for recurring sound effects, particle effects, etc. Really important that sounds never feel stale. We should have enough variants that it always feels fun. Also, holistically, the sounds should synergize together and be thematically cohesive. The variants should also synergize and be similar but different enough to be fun and not stale. Again, spin up any subagents needed to work on different tasks and parallelize

## 17. Light and movement

> [Local screenshot and attachment details omitted.]
>
> Feature: when looking at a card, I want to be able to tilt the card around. If I'm on my computer, I should be able to drag my mouse and tilt the card to be able to see simulated light hitting the card. The reason we do this in real life is to see how shiny it is / how the texture looks / how the light bounces off of the card. We want to be able to admire and observe how special each card is!
>
> For mobile, we should leverage the phone's gyroscope so that you can tilt the phone and be able to feel like your tilt is directly controlling the tilt of the card. It should feel in sync.
>
> Let's try to make these effects as true to real life as possible for every card and to simulate the light / texture / design of every single card and how the holo effects might be. Special cards should look and work wayyyy cooler than normal cards

## 18. Make it easy to host

> Let's do another polish pass and make this as fun as possible and easy to use. Make sure it's as easy and intuitive as possible, polished, and cleaned up. I want to get this ready to share on GitHub (so someone can self host -- so we should include self hosting instructions / agents.md files to make it plug and play -- plus a get started super short prompt to run this for yourself)

## 19. Build anticipation

> When opening packs, sound effects should be in ascending pitch / be building anticipation towards the best pulls.

## 20. More sets, a clearer map and sharing the project

> Okay, let's also add support for all of the other sets of Riffbound. I want to support every single set of Riffbound in this same exact way. I think we just need to add a selector at the top of the page so that way we can swap between our sets. And then in that selector, it should be a custom bespoke selector so that way each set name is also accompanied by its progress bar towards how close we are to completing that set. I think that would be pretty cool. And then it should be probably sorted by how recently the set was released. And then we can click on that. We can swap between any of the sets as we want. And then when we click on a new set, it should load the new artwork at the top. It should load all the new cards. It should load our progress. And it should change all the logic so that way now we're tracking that new set. And all users connected should be able to swap between sets at will and work on any set that they want at a given time. Ultimately, we just want to be able to make it super easy to support every single set for Riftbound right now, right away, so that way if I publish this to GitHub, someone could use this for any set of Riftbound that they're opening. And I want it to be as easy as possible for someone to get started with and for someone to use this and host on their own network. I'm not going to host this publicly. I don't care. This isn't something I want to host publicly, [hosting account reference omitted]. But it's something super simple, super easy to use, and I hope it helps the Riftbound community. My goal, I think that this should probably be in the GitHub readme, is like, you know, my goal was just to make opening cards a little bit more fun and a little bit more exciting, especially when you don't have a binder physically to fill in. I just wanted some fun way of tracking my cards. And I wanted to use this as a design, a way to test my design process and being able to iterate quickly. So it's mostly a little, a selfish project here as well. Also one thing, I noticed that the chart at the top with all the small boxes, it feels really hard actually to understand what is missing and what we, like, it's really hard to distinguish between what we have and what we're missing. I think it needs to be a bit more obvious about what we have and what we're missing. I think we maybe over-indexed on displaying the rarity color differences rather than making it obvious what we're missing, what we're not missing. Because like at a glance, I should be able to see everything that we're missing and not missing. Anyway, I think that's like pretty much it for all the things that I want. Yeah, again, overall I think we should just do one, an additional cleanup pass once we've implemented that. I just want to make sure we've done one more cleanup pass for our entire system. So we clean up any self-identifying information. Make sure that if I'm publishing this to a public repo that, you know, we're not accidentally publishing anything we shouldn't. I want to make sure that we've cleaned up, you know, any resources, any GitHub, any like sensitive environment resources, all that stuff. And make sure that we are as clean as possible and as ready as possible to publish this safely and to make sure that I'm not screwing myself with revealing any credentials or chat history or anything. I also want to publish the prompts that I used to make this. If someone wants to understand the prompts and understand what I have built, I want to share that as like a learning thing. So those, like the prompt history would be available for someone to use and to learn from because I think it's really important to share knowledge with other people. And although my prompts are not perfect, and I'm sure that the same results could have been achieved with different prompts, this is just the way that I did it and the things that I found important. And if someone wants to read that or understand how this was created and the exact prompts that were used, I just want to share that and share that knowledge with people. Also, just a note, this prompt was done with voice. [Personal aside omitted.] In terms of write authorization, I mean, write, look, this is a private, this is a self-hosted project that is not commercial and is for offline hosting and the fun of offline hosting. That's what I have to say about authorization. Let's push it to GitHub and share the resources. This is a non-commercial. We should make sure that the license for this project is non-commercial, probably GPL 3. Not the weight loss drug. Anyway, we want to make sure that this stays non-commercial and that nobody can use this for anything commercial. This code is for educational purposes. Anyway, that's probably important for the license. That's probably good. See ya

## 21. Real artwork on a fresh install

> Wait, so if someone downloads this from GitHub, they won't see any actual card art? Can we make it so that when they self host, it automatically pulls all the card art for every set so they get the same experience we do? This is CRUCIAL. Need to do this otherwise there's literally no point in sharing this

## 22. Leave the project ready for another collector

> Great. Let's make sure this is all wrapped up and that we cleaned everything up + finished here. I want to make sure the codebase is cleaned up / documented / everything is clear and able to be improved upon or immediately used by someone else if they want this!
