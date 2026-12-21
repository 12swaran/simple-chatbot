const chat = document.getElementById("chat");
const form = document.getElementById("form");
const input = document.getElementById("input");
const history = [];

function addMessage(text, who) {
  const div = document.createElement("div");
  div.className = "msg " + who;
  div.style.whiteSpace = "pre-wrap";
  div.textContent = text;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
  return div;
}

async function getReply(text) {
  const contents = [...history, { role: "user", parts: [{ text }] }];
  let res, data;
  try {
    res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents }),
      signal: AbortSignal.timeout(35000)
    });
    data = await res.json();
  } catch (err) {
    if (err.name === "TimeoutError") throw new Error("The reply took too long. Try again.");
    // server.js always answers with JSON, so anything else means it isn't serving this page.
    throw new Error("Not connected to the chatbot server. Run npm start, then open http://localhost:3000");
  }
  if (!res.ok) throw new Error(res.status + ": " + (data.error?.message || "Request failed"));
  const parts = data.candidates?.[0]?.content?.parts || [];
  const reply = parts.map(p => p.text || "").join("") || "(no reply)";
  history.push(contents.at(-1), { role: "model", parts: [{ text: reply }] });
  return reply;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  addMessage(text, "user");
  input.value = "";
  const bubble = addMessage("...", "bot");
  try {
    bubble.textContent = await getReply(text);
  } catch (err) {
    bubble.textContent = "Error: " + err.message;
  }
  chat.scrollTop = chat.scrollHeight;
});

addMessage("Hi! Ask me something.", "bot");