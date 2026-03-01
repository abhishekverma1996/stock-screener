const WATCHLIST_STORAGE_KEY = 'watchlist.v2';
const LEGACY_STORAGE_KEY = 'watchlist.symbols';
const DEFAULT_GROUP_ID = 'default';
const DEFAULT_GROUP_NAME = 'Default';

function createDefaultState(items = []) {
  return {
    groups: [{ id: DEFAULT_GROUP_ID, name: DEFAULT_GROUP_NAME }],
    items,
  };
}

function makeGroupId() {
  return `group_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeGroups(groups) {
  const valid = Array.isArray(groups)
    ? groups
        .filter((group) => group && typeof group.id === 'string' && typeof group.name === 'string')
        .map((group) => ({ id: group.id, name: group.name.trim() || DEFAULT_GROUP_NAME }))
    : [];

  if (!valid.some((group) => group.id === DEFAULT_GROUP_ID)) {
    valid.unshift({ id: DEFAULT_GROUP_ID, name: DEFAULT_GROUP_NAME });
  }

  const seen = new Set();
  return valid.filter((group) => {
    if (seen.has(group.id)) return false;
    seen.add(group.id);
    return true;
  });
}

function normalizeItems(items, groups) {
  const groupIds = new Set(groups.map((group) => group.id));
  const seenSymbols = new Set();

  return (Array.isArray(items) ? items : [])
    .filter((item) => item && typeof item.symbol === 'string')
    .map((item) => ({
      symbol: item.symbol.trim().toUpperCase(),
      groupId: groupIds.has(item.groupId) ? item.groupId : DEFAULT_GROUP_ID,
      addedAt: typeof item.addedAt === 'number' ? item.addedAt : Date.now(),
    }))
    .filter((item) => {
      if (!item.symbol || seenSymbols.has(item.symbol)) return false;
      seenSymbols.add(item.symbol);
      return true;
    });
}

export function ensureWatchlistState(input) {
  const groups = normalizeGroups(input?.groups);
  const items = normalizeItems(input?.items, groups);
  return { groups, items };
}

export function normalizeWatchlistSymbol(rawSymbol, exchange = 'NSE') {
  const value = (rawSymbol || '').trim().toUpperCase();
  if (!value) return '';
  if (value.endsWith('.NS') || value.endsWith('.BO')) return value;
  return `${value}.${exchange === 'BSE' ? 'BO' : 'NS'}`;
}

export function loadWatchlistState() {
  if (typeof window === 'undefined') return createDefaultState();

  try {
    const v2Raw = localStorage.getItem(WATCHLIST_STORAGE_KEY);
    if (v2Raw) {
      const parsed = JSON.parse(v2Raw);
      return ensureWatchlistState(parsed);
    }
  } catch {}

  try {
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    const legacyList = legacyRaw ? JSON.parse(legacyRaw) : [];
    if (Array.isArray(legacyList) && legacyList.length > 0) {
      const items = legacyList
        .map((symbol) => normalizeWatchlistSymbol(symbol, 'NSE'))
        .filter(Boolean)
        .map((symbol) => ({ symbol, groupId: DEFAULT_GROUP_ID, addedAt: Date.now() }));
      return ensureWatchlistState(createDefaultState(items));
    }
  } catch {}

  return createDefaultState();
}

export function saveWatchlistState(state) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(ensureWatchlistState(state)));
  } catch {}
}

export function addGroup(state, name) {
  const watchlist = ensureWatchlistState(state);
  const trimmed = (name || '').trim();
  if (!trimmed) return watchlist;

  const exists = watchlist.groups.find((group) => group.name.toLowerCase() === trimmed.toLowerCase());
  if (exists) return watchlist;

  return {
    ...watchlist,
    groups: [...watchlist.groups, { id: makeGroupId(), name: trimmed }],
  };
}

export function renameGroup(state, groupId, nextName) {
  const watchlist = ensureWatchlistState(state);
  const trimmed = (nextName || '').trim();
  if (!trimmed) return watchlist;

  return {
    ...watchlist,
    groups: watchlist.groups.map((group) =>
      group.id === groupId ? { ...group, name: trimmed } : group
    ),
  };
}

export function upsertWatchlistItem(state, symbol, groupId = DEFAULT_GROUP_ID) {
  const watchlist = ensureWatchlistState(state);
  const normalized = normalizeWatchlistSymbol(symbol);
  if (!normalized) return { nextState: watchlist, action: 'noop' };

  const validGroupId = watchlist.groups.some((group) => group.id === groupId)
    ? groupId
    : DEFAULT_GROUP_ID;

  const existingIndex = watchlist.items.findIndex((item) => item.symbol === normalized);
  if (existingIndex === -1) {
    return {
      nextState: {
        ...watchlist,
        items: [...watchlist.items, { symbol: normalized, groupId: validGroupId, addedAt: Date.now() }],
      },
      action: 'added',
    };
  }

  const existing = watchlist.items[existingIndex];
  if (existing.groupId === validGroupId) {
    return { nextState: watchlist, action: 'exists' };
  }

  const nextItems = [...watchlist.items];
  nextItems[existingIndex] = { ...existing, groupId: validGroupId };
  return { nextState: { ...watchlist, items: nextItems }, action: 'moved' };
}

export function moveWatchlistItem(state, symbol, groupId) {
  return upsertWatchlistItem(state, symbol, groupId).nextState;
}

export function removeWatchlistItem(state, symbol) {
  const watchlist = ensureWatchlistState(state);
  const normalized = normalizeWatchlistSymbol(symbol);
  return {
    ...watchlist,
    items: watchlist.items.filter((item) => item.symbol !== normalized),
  };
}
