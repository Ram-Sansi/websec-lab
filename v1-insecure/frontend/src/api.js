// v1-insecure/frontend/src/api.js
// Matches v1 backend semantics: no auth, permissive CORS, client-trusted totals.

const BASE =
  (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_BASE) ||
  (typeof window !== "undefined" ? window.location.origin : "http://localhost:4000");

// ------------- tiny fetch helper (no auth) -------------
async function http(path, { method = "GET", headers = {}, body, isForm = false } = {}) {
  const h = new Headers(headers);
  if (!isForm) h.set("Content-Type", "application/json");
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: h,
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
    credentials: "include",
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`${res.status} ${res.statusText}: ${t}`);
  }
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) return res.json();
  return res.text();
}

// ---------------- Products ----------------
export const getProducts = () => http("/api/products");
export const searchProducts = (q) => http(`/api/products/search?q=${encodeURIComponent(q)}`);
export const getProduct = (id) => http(`/api/products/${id}`);

// ---------------- Comments ----------------
export const getComments = (productId) => http(`/api/products/${productId}/comments`);
export const addComment = (productId, { username = "guest", text }) =>
  http(`/api/products/${productId}/comments`, {
    method: "POST",
    body: { username, text },
  });

// ---------------- Auth (present but not enforced in v1) ----------------
export const register = ({ username, password }) =>
  http("/api/register", { method: "POST", body: { username, password } });

export const login = ({ username, password }) =>
  http("/api/login", { method: "POST", body: { username, password } });

// ---------------- Cart (v1-insecure) ----------------
// In v1, backend uses userId from body/query and does not verify ownership.
const V1_USER_ID = 1;

export const getCart = () => http(`/api/cart?userId=${V1_USER_ID}`);

export const addToCartApi = ({ productId, qty }) =>
  http("/api/cart", { method: "POST", body: { userId: V1_USER_ID, productId, qty } });

// Provide both names to avoid import mismatch in pages
export const deleteCartItemApi = (id) => http(`/api/cart/${id}`, { method: "DELETE" });
export const deleteCartItem = (id) => deleteCartItemApi(id);

// ---------------- Checkout & Orders (v1-insecure) ----------------
// v1 trusts client-supplied line prices and total.
export async function checkoutApiFromCartItems(cartItems) {
  const items = cartItems.map((i) => ({
    productId: i.productId,
    qty: i.qty,
    price: i.price, // client controls price in v1
  }));
  const total = items.reduce((s, it) => s + Number(it.price) * Number(it.qty), 0);
  return http("/api/checkout", {
    method: "POST",
    body: { userId: V1_USER_ID, items, total },
  });
}

// Some pages may import checkoutApi by name
export const checkoutApi = (cartItems) => checkoutApiFromCartItems(cartItems);

export const getOrders = () => http("/api/orders");
export const getOrder = (id) => http(`/api/orders/${id}`); // IDOR: no auth in v1

// ---------------- Uploads (insecure: accepts any file) ----------------
export async function uploadImageApi(file) {
  const form = new FormData();
  form.append("file", file);
  const resp = await http("/api/upload/image", { method: "POST", isForm: true, body: form });

  // Normalize to { url } for the UI
  if (resp && typeof resp === "object") {
    if (resp.url) return { url: resp.url };
    if (resp.path) return { url: resp.path };
    if (resp.id) return { url: `/uploads/${resp.id}` };
  }
  if (typeof resp === "string" && resp.startsWith("/uploads/")) return { url: resp };
  throw new Error("Upload response not recognized");
}

// ---------------- Admin (v1-insecure: no auth/role checks) ----------------
export const adminListOrders = () => http("/api/admin/orders");
export const adminUpdateOrderStatus = (id, status) =>
  http(`/api/admin/orders/${id}`, { method: "PATCH", body: { status } });

export const adminCreateProduct = ({ name, price, description, image }) =>
  http("/api/admin/products", { method: "POST", body: { name, price, description, image } });

export const adminUpdateProduct = (id, { name, price, description, image }) =>
  http(`/api/admin/products/${id}`, { method: "PATCH", body: { name, price, description, image } });

export const adminDeleteProduct = (id) =>
  http(`/api/admin/products/${id}`, { method: "DELETE" });

// Explicit export (sometimes handy)
export default { BASE };
