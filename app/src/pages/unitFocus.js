// Set when a "Loading…" fallback unmounts while its h1 held focus; the page that replaces it consumes it once.
export const carry = { v: false };

// Read and clear the flag. True: the fallback h1 held focus, so the new page must focus its own h1.
export function takeCarry() {
  const v = carry.v;
  carry.v = false;
  return v;
}
