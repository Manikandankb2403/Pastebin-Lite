const express = require("express");
const cors = require("cors");

// Routes
const healthRoute = require("./routes/health");
const pasteRoutes = require("./routes/pastes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* =========================
   HOME PAGE (FRONTEND)
========================= */
app.get("/", (req, res) => {
  res.send(`
    <html>
      <head>
        <title>Pastebin Lite</title>
      </head>
      <body>
        <h2>Create a Paste</h2>

        <form method="POST" action="/create">
          <textarea name="content" rows="6" cols="60" required></textarea><br/><br/>

          TTL (seconds): <input type="number" min = "20" name="ttl_seconds" /><br/><br/>
          Max Views: <input type="number" name="max_views" /><br/><br/>

          <button type="submit">Create Paste</button>
        </form>
      </body>
    </html>
  `);
});

/* =========================
   HANDLE FORM SUBMIT
========================= */
app.post("/create", async (req, res) => {
  const baseUrl = `${req.protocol}://${req.get("host")}`;

  const payload = {
    content: req.body.content,
    ttl_seconds: req.body.ttl_seconds
      ? Number(req.body.ttl_seconds)
      : undefined,
    max_views: req.body.max_views
      ? Number(req.body.max_views)
      : undefined
  };

  const response = await fetch(`${baseUrl}/api/pastes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const data = await response.json();

  if (!response.ok) {
    return res.status(400).send(`<pre>${JSON.stringify(data)}</pre>`);
  }

  res.redirect(`/p/${data.id}`);
});

/* =========================
   API ROUTES
========================= */
app.use("/api/healthz", healthRoute);
app.use("/api/pastes", pasteRoutes);
app.use("/p", pasteRoutes);

module.exports = app;
