const express = require("express");
const Paste = require("../models/Paste");
const getNow = require("../utils/getNow");
const escapeHtml = require("../utils/escapeHtml");

const router = express.Router();


function generateId(length = 8) {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let id = "";
  for (let i = 0; i < length; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

router.post("/", async (req, res) => {
  const { content, ttl_seconds, max_views } = req.body;

  // Validation
  if (!content || typeof content !== "string" || !content.trim()) {
    return res.status(400).json({ error: "Invalid content" });
  }

  if (
    ttl_seconds !== undefined &&
    (!Number.isInteger(ttl_seconds) || ttl_seconds < 1)
  ) {
    return res.status(400).json({ error: "Invalid ttl_seconds" });
  }

  if (
    max_views !== undefined &&
    (!Number.isInteger(max_views) || max_views < 1)
  ) {
    return res.status(400).json({ error: "Invalid max_views" });
  }

  const id = generateId(8);
  const now = Date.now();

  await Paste.create({
    pasteId: id,
    content,
    createdAt: now,
    expiresAt: ttl_seconds ? now + ttl_seconds * 1000 : null,
    maxViews: max_views ?? null,
    views: 0
  });

  const baseUrl = `${req.protocol}://${req.get("host")}`;

  return res.status(201).json({
    id,
    url: `${baseUrl}/p/${id}`
  });
});

router.get("/:id", async (req, res) => {
  const paste = await Paste.findOne({ pasteId: req.params.id });
  if (!paste) {
    return req.baseUrl.startsWith("/api")
      ? res.status(404).json({ error: "Not found" })
      : res.status(404).send("Not found");
  }

  const now = getNow(req);

  if (paste.expiresAt && now >= paste.expiresAt) {
    return req.baseUrl.startsWith("/api")
      ? res.status(404).json({ error: "Expired" })
      : res.status(404).send("Expired");
  }

  if (paste.maxViews !== null && paste.views >= paste.maxViews) {
    return req.baseUrl.startsWith("/api")
      ? res.status(404).json({ error: "View limit exceeded" })
      : res.status(404).send("View limit exceeded");
  }

  // Count view
  paste.views += 1;
  await paste.save();

  // API response
  if (req.baseUrl.startsWith("/api")) {
    return res.json({
      content: paste.content,
      remaining_views:
        paste.maxViews !== null ? paste.maxViews - paste.views : null,
      expires_at:
        paste.expiresAt !== null
          ? new Date(paste.expiresAt).toISOString()
          : null
    });
  }

  // HTML response
  return res.send(`
    <html>
      <body>
        <pre>${escapeHtml(paste.content)}</pre>
      </body>
    </html>
  `);
});

module.exports = router;
