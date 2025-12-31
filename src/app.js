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


app.get("/", (req, res) => {
    res.send(`
      <html>
        <head>
          <title>Pastebin Lite</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              background: #f4f6f8;
              display: flex;
              justify-content: center;
              align-items: center;
              height: 100vh;
            }
  
            .container {
              background: #ffffff;
              padding: 30px;
              width: 500px;
              border-radius: 8px;
              box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            }
  
            h2 {
              text-align: center;
              margin-bottom: 20px;
            }
  
            textarea {
              width: 100%;
              height: 120px;
              padding: 10px;
              font-size: 14px;
              border-radius: 4px;
              border: 1px solid #ccc;
              resize: vertical;
            }
  
            .field {
              margin-top: 15px;
            }
  
            label {
              font-size: 14px;
              font-weight: bold;
            }
  
            input {
              width: 100%;
              padding: 8px;
              margin-top: 5px;
              border-radius: 4px;
              border: 1px solid #ccc;
            }
  
            button {
              width: 100%;
              margin-top: 20px;
              padding: 10px;
              background: #2563eb;
              color: white;
              border: none;
              border-radius: 4px;
              font-size: 15px;
              cursor: pointer;
            }
  
            button:hover {
              background: #1e4fd6;
            }
  
            .note {
              margin-top: 10px;
              font-size: 12px;
              color: #666;
              text-align: center;
            }
          </style>
        </head>
  
        <body>
          <div class="container">
            <h2>Pastebin Lite</h2>
  
            <form method="POST" action="/create">
              <label>Paste Content</label>
              <textarea name="content" required></textarea>
  
              <div class="field">
                <label>TTL (seconds – optional)</label>
                <input type="number" name="ttl_seconds" min="1" />
              </div>
  
              <div class="field">
                <label>Max Views (optional)</label>
                <input type="number" name="max_views" min="1" />
              </div>
  
              <button type="submit">Create Paste</button>
            </form>
  
            <div class="note">
              Share the generated link to view the paste
            </div>
          </div>
        </body>
      </html>
    `);
});  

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

  res.send(`
    <html>
      <head>
        <title>Paste Created</title>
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
            width: 480px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            text-align: center;
          }
  
          h3 {
            color: #16a34a;
            margin-bottom: 10px;
          }
  
          p {
            margin-bottom: 15px;
            font-size: 14px;
            color: #444;
          }
  
          .link-box {
            background: #f1f5f9;
            padding: 10px;
            border-radius: 4px;
            word-break: break-all;
            margin-bottom: 15px;
            font-size: 14px;
          }
  
          .btn {
            display: inline-block;
            padding: 8px 14px;
            margin: 5px;
            background: #2563eb;
            color: white;
            border-radius: 4px;
            text-decoration: none;
            font-size: 14px;
            border: none;
            cursor: pointer;
          }
  
          .btn:hover {
            background: #1e4fd6;
          }
  
          .btn-copy {
            background: #16a34a;
          }
  
          .btn-copy:hover {
            background: #12803c;
          }
        </style>
      </head>
  
      <body>
        <div class="card">
          <h3>✅ Paste Created Successfully</h3>
          <p>Share this link to view your paste:</p>
  
          <div id="pasteLink" class="link-box">
            ${baseUrl}/p/${data.id}
          </div>
  
          <button class="btn btn-copy" onclick="copyLink()">Copy Link</button>
          <a class="btn" href="/p/${data.id}">View Paste</a>
        </div>
  
        <script>
          function copyLink() {
            const text = document.getElementById("pasteLink").innerText;
            navigator.clipboard.writeText(text).then(() => {
              const btn = document.querySelector(".btn-copy");
              btn.innerText = "Copied!";
              setTimeout(() => {
                btn.innerText = "Copy Link";
              }, 1500);
            });
          }
        </script>
      </body>
    </html>
  `);
  
});

app.use("/api/healthz", healthRoute);
app.use("/api/pastes", pasteRoutes);
app.use("/p", pasteRoutes);

module.exports = app;
