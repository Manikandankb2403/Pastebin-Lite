const express = require("express");
const cors = require("cors");

const healthRoute = require("./routes/health");
const pasteRoutes = require("./routes/pastes");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/healthz", healthRoute);
app.use("/api/pastes", pasteRoutes);
app.use("/p", pasteRoutes);
const express = require("express");
const fetch = (...args) =>
  import("node-fetch").then(({ default: fetch }) => fetch(...args));

app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.send(`
    <html>
      <head>
        <title>Pastebin Lite</title>
      </head>
      <body>
        <h2>Create a Paste</h2>

        <form method="POST" action="/create">
          <label>Content:</label><br/>
          <textarea name="content" rows="6" cols="60" required></textarea><br/><br/>

          <label>TTL (seconds, optional):</label><br/>
          <input type="number" name="ttl_seconds" /><br/><br/>

          <label>Max Views (optional):</label><br/>
          <input type="number" name="max_views" /><br/><br/>

          <button type="submit">Create Paste</button>
        </form>
      </body>
    </html>
  `);
});

app.post("/create", async (req, res) => {
  const payload = {
    content: req.body.content,
    ttl_seconds: req.body.ttl_seconds
      ? Number(req.body.ttl_seconds)
      : undefined,
    max_views: req.body.max_views
      ? Number(req.body.max_views)
      : undefined
  };

  const baseUrl = `${req.protocol}://${req.get("host")}`;

  const response = await fetch(`${baseUrl}/api/pastes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const data = await response.json();

  if (!response.ok) {
    return res.status(400).send(`<pre>${JSON.stringify(data)}</pre>`);
  }

  // Redirect to paste page
  res.redirect(`/p/${data.id}`);
});

module.exports = app;
