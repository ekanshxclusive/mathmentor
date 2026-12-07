export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "AI_API_KEY is missing in environment variables" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const userPrompt =
      body.prompt ||
      body.message ||
      body.question ||
      (Array.isArray(body.messages) && body.messages.length
        ? body.messages[body.messages.length - 1].content
        : "");

    if (!userPrompt || !String(userPrompt).trim()) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    const messages = [];

    if (body.systemInstruction) {
      messages.push({ role: "system", content: String(body.systemInstruction) });
    } else {
      messages.push({
        role: "system",
        content:
          "You are OU MathProf AI, a helpful mathematics tutor for Osmania University BCA students covering Multivariable Calculus and Linear Algebra clearly step by step."
      });
    }

    if (Array.isArray(body.history)) {
      for (const item of body.history) {
        const role = item.role === "model" || item.role === "assistant" ? "assistant" : "user";
        const content =
          item.content ||
          item.text ||
          (Array.isArray(item.parts) ? item.parts.map((p) => p.text || "").join("") : "");
        if (content) {
          messages.push({ role, content: String(content) });
        }
      }
    }

    messages.push({ role: "user", content: String(userPrompt) });

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey.trim()}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://mathmentor-liart.vercel.app",
        "X-Title": "OU MathProf AI"
      },
      body: JSON.stringify({
        model: "openrouter/free",
        messages
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || "OpenRouter API request failed",
        details: data
      });
    }

    const text = data?.choices?.[0]?.message?.content?.trim() || "";
    return res.status(200).json({
      text,
      reply: text,
      response: text
    });
  } catch (err) {
    return res.status(500).json({
      error: err?.message || "Internal server error"
    });
  }
}