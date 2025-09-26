// src/api.js (v2-secure frontend)
const BASE = "http://localhost:4000"; // change if v2 backend uses a different port

function authHeaders() {
  const token = localStorage.getItem("ws_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function absMedia(u) {
  if (!u) return "";
  let url = String(u).trim();

  // normalize common cases
  if (url.startsWith("media/")) url = "/" + url;      // -> "/media/..."
  if (!url.startsWith("/") && !url.startsWith("http")) url = "/" + url;

  // absolute already?
  if (url.startsWith("http://") || url.startsWith("https://")) return url;

  return `${BASE}${url}`; // "/media/..." -> "http://localhost:4000/media/..."
}
/* Products */
export async function getProducts() {
  const r = await fetch(`${BASE}/api/products`);
  return r.json();
}
export async function searchProducts(q) {
  const r = await fetch(`${BASE}/api/products/search?q=${encodeURIComponent(q)}`);
  return r.json();
}
export async function getProduct(id){
  const r = await fetch(`${BASE}/api/products/${id}`);
  return r.json();
}

/* Comments */
export async function getComments(productId){
  const r = await fetch(`${BASE}/api/products/${productId}/comments`);
  return r.json();
}
export async function addComment(productId, { text }) {
  const r = await fetch(`${BASE}/api/products/${productId}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ text })
  });
  return r.json();
}

/* Auth */
export async function register({ username, password }) {
  const r = await fetch(`${BASE}/api/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });
  return r.json();
}

export async function login({ username, password }) {
  const r = await fetch(`${BASE}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });
  return r.json();
}

export async function getMe() {
  const r = await fetch(`${BASE}/api/me`, { headers: { ...authHeaders() } });
  const data = await r.json();
  // unwrap if backend returns { me: {...} }
  return data?.me ?? data;
}


/* Cart */
export async function getCart() {
  const r = await fetch(`${BASE}/api/cart`, { headers: { ...authHeaders() }});
  return r.json();
}
export async function addToCartApi({ productId, qty }) {
  const r = await fetch(`${BASE}/api/cart`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ productId, qty })
  });
  return r.json();
}
export async function deleteCartItemApi(id) {
  const r = await fetch(`${BASE}/api/cart/${id}`, {
    method: "DELETE",
    headers: { ...authHeaders() }
  });
  return r.json();
}

/* Checkout & Orders */
export async function checkoutApi(items) {
  const r = await fetch(`${BASE}/api/checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ items })
  });
  return r.json();
}
export async function getOrders() {
  const r = await fetch(`${BASE}/api/orders`, { headers: { ...authHeaders() }});
  return r.json();
}
export async function getOrder(id) {
  const r = await fetch(`${BASE}/api/orders/${id}`, { headers: { ...authHeaders() }});
  return r.json();
}

/* Admin */
export async function adminCreateProduct(product) {
  const r = await fetch(`${BASE}/api/admin/products`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(product)
  });
  return r.json();
}
export async function adminUpdateProduct(id, product) {
  const r = await fetch(`${BASE}/api/admin/products/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(product)
  });
  return r.json();
}
export async function adminDeleteProduct(id) {
  const r = await fetch(`${BASE}/api/admin/products/${id}`, {
    method: "DELETE",
    headers: { ...authHeaders() }
  });
  return r.json();
}

export async function uploadImage(file) {
  const fd = new FormData();
  fd.append("file", file);
  const r = await fetch(`${BASE}/api/upload/image`, {
    method: "POST",
    headers: { ...authHeaders() }, // no Content-Type; browser sets boundary
    body: fd
  });
  return r.json(); // expect { id, url }
}

export async function adminListOrders() {
  const r = await fetch(`${BASE}/api/admin/orders`, { headers: { ...authHeaders() }});
  return r.json();
}
export async function adminUpdateOrderStatus(id, status) {
  const r = await fetch(`${BASE}/api/admin/orders/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ status })
  });
  return r.json();
}

export default { BASE };
