/** Shared locale-independent matching for searchable controls. */
export const normalizeSearchText = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
