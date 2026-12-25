export const AFFILIATE_PATH = "/afiliado";
export const AFFILIATE_LOGIN_PATH = "/auth?redirect=/afiliado";
// A confirmation link can arrive in a different tab/device, so email signups
// must carry the affiliate destination in the URL instead of only in sessionStorage.
export function signupRedirectUrl(origin: string, isAffiliateFlow: boolean) {
  return new URL(isAffiliateFlow ? AFFILIATE_LOGIN_PATH : "/", origin).href;
}

const RETURN_KEY = "agendaaipro:affiliate-google-return";
const RETURN_TTL_MS = 15 * 60 * 1000;

type ReturnStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function rememberAffiliateOAuth(storage: ReturnStorage, now = Date.now()) {
  storage.setItem(RETURN_KEY, String(now + RETURN_TTL_MS));
}

export function clearAffiliateOAuth(storage: ReturnStorage) {
  storage.removeItem(RETURN_KEY);
}

export function hasAffiliateOAuth(storage: ReturnStorage, now = Date.now()) {
  const saved = storage.getItem(RETURN_KEY);
  const expires = Number(saved);
  if (saved && expires > now && expires <= now + RETURN_TTL_MS) return true;
  if (saved !== null) clearAffiliateOAuth(storage);
  return false;
}
