export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!process.env.OPENAI_API_KEY) return res.status(503).json({ error: "OpenAI is not configured yet. Add OPENAI_API_KEY in Vercel." });
  try {
    const body = req.body || {};
    const message = body.message;
    const context = body.context || {};
    if (!message) return res.status(400).json({ error: "A voice message is required." });
    const prompt = "Live workspace context:\n" + JSON.stringify(context) + "\n\nUser said:\n" + message;
    const response = await fetch("https://api.openai.com/v1/responses", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + process.env.OPENAI_API_KEY }, body: JSON.stringify({ model: process.env.OPENAI_MODEL || "gpt-4o-mini", input: [{ role: "system", content: [{ type: "input_text", text: "You are Yara AI, a warm voice-first studio project assistant. Answer naturally like a real conversation using the live workspace context. Ask follow-up questions when needed. Never claim a project change was saved. For edits, describe a precise proposal and say approval is required before saving." }] }, { role: "user", content: [{ type: "input_text", text: prompt }] }], max_output_tokens: 500 }) });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: (data.error && data.error.message) || "OpenAI request failed." });
    return res.status(200).json({ reply: data.output_text || "I’m ready. What would you like me to check?" });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Yara AI could not respond." });
  }
}
