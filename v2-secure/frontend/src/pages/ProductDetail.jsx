// src/pages/ProductDetail.jsx (v2-secure, with absolute media URLs)
import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getProduct, getComments, addComment, addToCartApi, absMedia } from "../api.js";

export default function ProductDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [product, setProduct] = React.useState(null);
  const [comments, setComments] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState(null);
  const [commentText, setCommentText] = React.useState("");
  const [posting, setPosting] = React.useState(false);

  async function load() {
    setLoading(true);
    setErr(null);
    try {
      const [p, c] = await Promise.all([getProduct(id), getComments(id)]);
      setProduct(p || null);
      setComments(Array.isArray(c) ? c : []);
    } catch (e) {
      setErr("Failed to load product");
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    if (id) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function addToCart() {
    try {
      await addToCartApi({ productId: Number(id), qty: 1 });
      alert("Added to cart");
      nav("/cart");
    } catch (e) {
      if (String(e).includes("401")) {
        alert("Please log in to add items to cart.");
        nav("/login");
      } else {
        alert("Failed to add to cart");
      }
    }
  }

  async function submitComment(e) {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPosting(true);
    setErr(null);
    try {
      await addComment(Number(id), { text: commentText });
      setCommentText("");
      const c = await getComments(id);
      setComments(Array.isArray(c) ? c : []);
    } catch (e2) {
      if (String(e2).includes("401")) {
        alert("Please log in to post comments.");
        nav("/login");
      } else {
        setErr("Failed to post comment");
      }
    } finally {
      setPosting(false);
    }
  }

  if (loading) return <div style={{ padding: 20 }}>Loading…</div>;
  if (err) return <div style={{ padding: 20, color: "red" }}>{err}</div>;
  if (!product) return <div style={{ padding: 20 }}>Not found.</div>;

  return (
    <div className="card" style={{ display: "grid", gap: 16 }}>
      <div>
        {product.image ? (
          <img
            src={absMedia(product.image)}
            alt={product.name}
            style={{ maxWidth: 420, width: "100%", borderRadius: 8, marginBottom: 12 }}
          />
        ) : null}
        <h2 style={{ margin: 0 }}>{product.name}</h2>
        <div className="muted">£{Number(product.price).toFixed(2)}</div>
        {product.description ? (
          <p style={{ marginTop: 8 }}>{product.description}</p>
        ) : null}
        <button onClick={addToCart}>Add to Cart</button>
      </div>

      <div style={{ borderTop: "1px solid #eee", paddingTop: 12 }}>
        <h3 style={{ marginTop: 0 }}>Comments</h3>
        {comments.length === 0 && <div className="muted">No comments yet.</div>}
        <ul style={{ display: "grid", gap: 8, paddingLeft: 16 }}>
          {comments.map(c => (
            <li key={c.id}>
              <strong>{c.username}</strong>: <span>{c.text}</span>
            </li>
          ))}
        </ul>

        <form onSubmit={submitComment} style={{ display: "grid", gap: 8, marginTop: 12 }}>
          <textarea
            placeholder="Write a comment…"
            value={commentText}
            onChange={e => setCommentText(e.target.value)}
            rows={3}
          />
          <div>
            <button type="submit" disabled={posting}>
              {posting ? "Posting…" : "Post Comment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
