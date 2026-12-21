const http = require("http");
const fs = require("fs");
const path = require("path");

const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-3.1-flash-lite";
const PORT = process.env.PORT || 3000;

if (!API_KEY) {
  console.error("GEMINI_API_KEY is missing. Copy .env.example to .env and add your key.");
  process.exit(1);
}

// Only these files are served, so .env can never be downloaded.
const FILES = {
  "/": ["index.html", "text/html"],
  "/script.js": ["script.js", "text/javascript"]
};

const server = http.createServer(async (req, res) => {
  const sendJson = (status, body) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(body);
  };

  if (req.method === "POST" && req.url === "/api/chat") {
    try {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const reply = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
          body: Buffer.concat(chunks),
          signal: AbortSignal.timeout(30000)
        }
      );
      sendJson(reply.status, await reply.text());
    } catch (err) {
      console.error(err);
      sendJson(502, JSON.stringify({ error: { message: "Could not reach Gemini" } }));
    }
    return;
  }

  const file = req.method === "GET" && FILES[req.url];
  if (!file) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  res.writeHead(200, { "Content-Type": file[1] + "; charset=utf-8" });
  fs.createReadStream(path.join(__dirname, file[0])).pipe(res);
});

server.listen(PORT, "127.0.0.1", () => console.log(`Chatbot running at http://localhost:${PORT}`));
