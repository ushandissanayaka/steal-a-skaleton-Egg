---
game: Steal a Skeleton Egg
gameId: steal-a-skeleton-Egg
gameSlug: steal-a-skeleton-Egg
multiplayer: true
canDie: false
hasScore: true
leaderboards: [most_strength, most_money]
gameplayAds: false
---

# Boxity integration notes

- **canDie: false.** When a guardian catches a player they are knocked down for about 2 seconds and
  stand up again where they fell; nothing ends. The developer asked for ads only while the game
  loads, so there is no death screen.
- **Ads only while loading.** The game reports the `lobby` screen (banners) while it loads and joins a
  server, then `gameplay`, which is declared with banners off. Popups (Shop, Pet Index, panels) are not
  reported as their own screens, so they never get banners. Ad breaks Boxity starts on its own still
  pause the game (`onBreakStart` / `onBreakEnd`). No rewarded ads.
- **hasScore: true.** Two boards, declared in the client (`src/bloxity/bloxity.js`) and the server
  (`src/game/leaderboardReporter.js`): Most Strength and Most Money (best, compact, all time). The
  server reports them for signed-in players.
- **Saves.** The server keys progress by the verified Boxity account (`legion_<id>`), or for a guest by
  a secret key kept in their browser. The first time a guest signs in to an account with no progress,
  the guest's progress moves into it once.
- **Character.** `BloxityAvatar` draws a look with the platform character kit (`Legion.SDK.character.dress`, outfit key,
  `proportions: 'game'`) when it can; otherwise by hand: the skin texture from `getSkinTextureUrlFor` (pants, shirt,
  face, makeup), the six body parts, hat / hair / mask / back and every slot `getAccessorySlots()` lists. Custom
  characters load their own GLB (`getCharacterFor`), with accessories fitted by `characterAccessoryMatrix` / rig anchors
  and no skin, parts or proportions. The room replicates each player's equipped ids, proportions and outfit key (the
  server puts the verified `user.outfitKey` in at join); looks update live for you and for everyone else.
- **Walks.** `registerFeature('walks')`; a player's bought walk (`getWalkById(walkId)`) plays instead of the game's walk.
- **Signing in mid-game** stays in the same room: the client sends the new Legion token in an in-room `auth` message, the server verifies it and from then on saves to the account (the guest's progress carries over if the account has none).
  Guest progress follows into a new account from Boxity's `carriedFrom` guests or this browser's guest key, once.
- **Events.** The server declares knobs (`src/game/events.js`): coinsMultiplier, speedMultiplier, weather,
  lightIntensity, moveSpeed, jumpPower, gravity; polls the live values and sends them to every room ('knobs').
  The economy runs in the client, so the client applies the cash / Speed multipliers to what it earns.
- **Achievements.** 26 achievements (`src/shared/achievements.js`, the same file in client and server): eggs stolen,
  hatched and placed, hackers found, Speed, money earned, income, base level, shop, spins, Christmas quests, time played.
  The save carries lifetime counters (`life`); the SERVER works out what is unlocked from each save and keeps it in the
  profile (`ach`), so it never trusts a client's list and achievements follow the account to every device (and from a
  guest into the account on sign-in). Signed-in players also get each one as a Boxity Game Ribbon (badge): the server
  declares them on start (`src/game/badges.js`, retried every 30 s), calls `owned` on join and awards new ones in
  batches. The client shows an "Achievement unlocked!" banner and an Achievements window (the Awards button).
- **Game stats.** `src/game/statReporter.js` reports Speed, cash, income, eggs stolen / hatched, hackers found,
  achievements and time played to the player's Boxity profile every 60 s (signed-in players only).
- **Emotes, chat, Reset Character.** Emotes play on your character and are sent to the room (`emote`); Boxity chat
  messages show as a bubble over the sender's name tag (the room shares each player's Boxity account id, `uid`);
  Boxity's "Reset Character" (`respawn_request`) takes you back to your base.
- **Settings.** graphics_quality caps the auto quality, camera_sensitivity sets the camera, show_fps shows an FPS box,
  enable_chat turns chat bubbles on or off; the volumes drive the music and sounds.
- **Game Store: not used.** Nothing is sold for Gems; every shop item is bought with in-game cash.
