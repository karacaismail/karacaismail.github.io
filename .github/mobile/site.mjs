// Single source for where the catalog and the games live on the public host.
// Change `kok` here only. Build scripts, the games and the tests all read it.
export const origin='https://karacaismail.github.io'
export const kok='/games'
export const site=origin+kok
// Compile-time constants for the game bundles (see src/game.d.ts).
export const define={SITE:JSON.stringify(site),KOK:JSON.stringify(kok)}
