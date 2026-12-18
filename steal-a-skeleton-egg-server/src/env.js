// The Boxity environment the server runs in, as Boxity hosting injects it on every deploy (prod or
// stage). Every Boxity URL comes from here; prod is only the fallback when a variable is missing.

export const BLOXITY = {
  env: process.env.BLOXITY_ENV || 'prod',
  apiUrl: process.env.BLOXITY_API_URL || 'https://api.bloxity.io',
  matchmakerUrl: process.env.BLOXITY_MATCHMAKER_URL || 'https://play.bloxity.io',
  portalUrl: process.env.BLOXITY_PORTAL_URL || 'https://bloxity.io',
  staticUrl: process.env.BLOXITY_STATIC_URL || 'https://static.bloxity.io',
};

export const GAME_SLUG = process.env.BLOXITY_GAME_SLUG || process.env.GAME_SLUG || 'steal-a-skeleton-egg';
// The game's id on Bloxity: Boxity hosting injects BLOXITY_GAME_ID; otherwise it is this game's own id.
export const GAME_ID = process.env.BLOXITY_GAME_ID || 'steal-a-skeleton-egg';
