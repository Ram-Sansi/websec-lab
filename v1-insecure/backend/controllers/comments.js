// backend/controllers/comments.js
import { runQuery } from "../db.js";

export async function listComments(req, res) {
  try {
    const productId = req.params.productId;
    const comments = await runQuery(`SELECT * FROM comments WHERE productId=${productId}`);
    res.json(comments);
  } catch (err) {
    console.error("listComments error:", err);
    res.status(500).json({ error: "Server error" });
  }
}

export async function addComment(req, res) {
  try {
    const productId = req.params.productId;
    const { username, text } = req.body;
    await runQuery(`INSERT INTO comments (productId, username, text) VALUES (${productId}, '${username}', '${text}')`);
    res.json({ message: "Comment added (insecure)" });
  } catch (err) {
    console.error("addComment error:", err);
    res.status(500).json({ error: "Server error" });
  }
}
