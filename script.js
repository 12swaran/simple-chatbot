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
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents }),
    signal: AbortSignal.timeout(30000)
  });
  const data = await res.json();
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