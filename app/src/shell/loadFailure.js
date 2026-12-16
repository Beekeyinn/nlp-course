// A rejected dynamic import (chunk 404, offline, stale deploy) stays rejected: only a page reload recovers it.
const LOAD_FAILURE = /dynamically imported module|importing a module script failed|failed to fetch|ChunkLoadError|Loading (CSS )?chunk/i;

export const isLoadFailure = (e) => LOAD_FAILURE.test(`${e?.name ?? ""} ${e?.message ?? ""}`);

export const reloadPage = () => window.location.reload();
