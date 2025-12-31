const express = require("express");
const Paste = require("../models/Paste");
const getNow = require("../utils/getNow");
const escapeHtml = require("../utils/escapeHtml");

const router = express.Router();

/* =====================================
   ID GENERATOR
===================================== */
function generateId(length = 8) {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let id = "";
  for (let i = 0; i < length; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

/* =====================================
   ERROR PAGE (HTML UI)
===================================== */
function renderErrorPage(title, message) {
  return `
    <html>
      <head>
        <title>${title}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            background: #f4f6f8;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
          }

          .card {
            background: white;
            padding: 30px;
            width: 450px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            text-align: center;
          }

          h2 {
            color: #dc2626;
            margin-bottom: 10px;
          }

          p {
            color: #444;
            margin-bottom: 20px;
          }

          a {
            text-decoration: none;
            background: #2563eb;
            color: white;
            padding: 8px 14px;
            border-radius: 4px;
            font-size: 14px;
          }

          a:hover {
            background: #1e4fd6;
          }
        </style>
      </head>

      <body>
        <div class="card">
          <h2>${title}</h2>
          <p>${message}</p>
          <a href="/">Create New Paste</a>
        </div>
      </body>
    </html>
  `;
}

/* =====================================
   POST /api/pastes  (CREATE)
===================================== */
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

/* =====================================
   GET /api/pastes/:id  (JSON)
   GET /p/:id           (HTML)
===================================== */
router.get("/:id", async (req, res) => {
  const isApi = req.baseUrl.startsWith("/api");

  const paste = await Paste.findOne({ pasteId: req.params.id });

  if (!paste) {
    return isApi
      ? res.status(404).json({ error: "Not found" })
      : res.status(404).send(
          renderErrorPage(
            "Paste Not Found",
            "This paste does not exist or may have been deleted."
          )
        );
  }

  const now = getNow(req);

  if (paste.expiresAt && now >= paste.expiresAt) {
    return isApi
      ? res.status(404).json({ error: "Expired" })
      : res.status(404).send(
          renderErrorPage(
            "Paste Expired",
            "This paste has expired and is no longer available."
          )
        );
  }

  if (paste.maxViews !== null && paste.views >= paste.maxViews) {
    return isApi
      ? res.status(404).json({ error: "View limit exceeded" })
      : res.status(404).send(
          renderErrorPage(
            "View Limit Reached",
            "This paste has reached its maximum number of views."
          )
        );
  }

  // Count view
  paste.views += 1;
  await paste.save();

  // API response
  if (isApi) {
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
      <head>
        <title>View Paste</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            background: #f4f6f8;
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 40px;
          }

          .container {
            background: white;
            width: 80%;
            max-width: 800px;
            padding: 25px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
          }

          h2 {
            text-align: center;
            margin-bottom: 15px;
          }

          .meta {
            display: flex;
            justify-content: space-between;
            margin-bottom: 15px;
            font-size: 13px;
            color: #444;
          }

          .badge {
            background: #e5e7eb;
            padding: 4px 8px;
            border-radius: 12px;
            font-weight: bold;
          }

          pre {
            background: #0f172a;
            color: #e5e7eb;
            padding: 15px;
            border-radius: 6px;
            overflow-x: auto;
            white-space: pre-wrap;
            word-wrap: break-word;
            font-size: 14px;
            line-height: 1.5;
          }

          .footer {
            margin-top: 15px;
            font-size: 12px;
            text-align: center;
            color: #666;
          }
        </style>
      </head>

      <body>
        <div class="container">
          <h2>📄 Paste Content</h2>

          <div class="meta">
            <div>
              👁️ Views:
              <span class="badge">${paste.views}</span>
            </div>

            <div>
              🔢 Remaining:
              <span class="badge">
                ${
                  paste.maxViews !== null
                    ? paste.maxViews - paste.views
                    : "Unlimited"
                }
              </span>
            </div>
          </div>

          <pre>${escapeHtml(paste.content)}</pre>

          <div class="footer">
            Shared via Pastebin Lite
          </div>
        </div>
      </body>
    </html>
  `);
});

module.exports = router;
