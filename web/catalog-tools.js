// Catalog filtering and favorite-update tracking shared by the site and the desktop app.
// Pure functions over plain catalog objects so they can be tested in Node.
((root) => {
  const DAY = 86400000;
  const time = value => { const parsed = Date.parse(value || ""); return Number.isFinite(parsed) ? parsed : 0; };
  /** Last moment the script changed: its update, or its publication when it was never edited. */
  const changedAt = script => Math.max(time(script.updated_at), time(script.published_at), time(script.created_at));

  /**
   * Narrows a script list. Options (all optional):
   *   author  — author uuid
   *   period  — "7" | "30" | "90" days since the last change
   *   withMap — only scripts bound to a map
   *   only    — Set of uuids (e.g. favorites) to keep
   *   now     — clock for tests
   */
  function filterScripts(scripts, options = {}) {
    const now = options.now ?? Date.now();
    const days = Number(options.period) || 0;
    return scripts.filter(script => {
      if (options.author && script.author_uuid !== options.author) return false;
      if (days && now - changedAt(script) > days * DAY) return false;
      if (options.withMap && !script.user_map_id && !script.user_map_internal_id) return false;
      if (options.only && !options.only.has(script.uuid)) return false;
      return true;
    });
  }

  /** Case-insensitive search over name and description, used on the author page. */
  function searchScripts(scripts, query) {
    const needle = String(query || "").toLocaleLowerCase().trim();
    if (!needle) return scripts;
    return scripts.filter(script => [script.name, script.description, script.uuid].join(" ").toLocaleLowerCase().includes(needle));
  }

  /**
   * Favorites that changed since the user last looked at them.
   * `seen` maps uuid -> last change time the user saw. A favorite with no
   * entry yet is recorded as seen (it is new to the list, not updated).
   * Returns { updated: [scripts], seen: nextSeenMap }.
   */
  function favoriteUpdates(scripts, favorites, seen = {}) {
    const next = {}, updated = [];
    for (const script of scripts) {
      if (!favorites.has(script.uuid)) continue;
      const changed = changedAt(script);
      const known = Number(seen[script.uuid]);
      if (!Number.isFinite(known) || !(script.uuid in seen)) { next[script.uuid] = changed; continue; }
      next[script.uuid] = known;
      if (changed > known) updated.push(script);
    }
    updated.sort((a, b) => changedAt(b) - changedAt(a));
    return { updated, seen: next };
  }

  /** Marks scripts as seen at their current version. */
  function markSeen(seen, scripts) {
    const next = { ...seen };
    for (const script of scripts) next[script.uuid] = changedAt(script);
    return next;
  }

  root.CATALOG_TOOLS = { filterScripts, searchScripts, favoriteUpdates, markSeen, changedAt };
})(globalThis);
