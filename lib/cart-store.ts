export type CartItem = {
  id: string;
  productId: string;
  productName: string;
  productImage: string;
  optionId: string;
  optionLabel: string;
  quantity: number;
  unitPrice: number;
  shippingRegion: "mainland" | "jeju" | "remote";
  shippingSurcharge: number;
  recipient: string;
  phone: string;
  address: string;
  note: string;
  createdAt: string;
};

const STORAGE_KEY = "sanjirok-cart-v1";
const CART_EVENT = "sanjirok-cart-changed";

export function readCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeCart(items: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 100)));
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {}
}

export function addToCart(item: Omit<CartItem, "id" | "createdAt">): CartItem[] {
  const current = readCart();
  const next: CartItem[] = [
    { ...item, id: crypto.randomUUID(), createdAt: new Date().toISOString() },
    ...current,
  ];
  writeCart(next);
  return next;
}

export function removeFromCart(ids: string[]): CartItem[] {
  const removeSet = new Set(ids);
  const next = readCart().filter(item => !removeSet.has(item.id));
  writeCart(next);
  return next;
}

export function updateCartQuantity(id: string, quantity: number): CartItem[] {
  const safeQty = Math.max(1, Math.min(1000, Math.floor(quantity || 1)));
  const next = readCart().map(item => (item.id === id ? { ...item, quantity: safeQty } : item));
  writeCart(next);
  return next;
}

export function onCartChange(listener: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(CART_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CART_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}
