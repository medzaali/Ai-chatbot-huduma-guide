import services from "./services.js";

const systemMessage = {
  role: "system",
  content: `You are a helpful assistant that answers questions about huduma services. Use the service information below to answer accurately. If the information does not contain the answer, say so rather than guessing.

Service information:
${JSON.stringify(services)}`,
};

function sendError(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendError(res, 405, "METHOD_NOT_ALLOWED", "Only POST requests are allowed.");
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return sendError(res, 400, "INVALID_JSON", "The request body must be valid JSON.");
    }
  }

  if (
    !body ||
    !Array.isArray(body.messages) ||
    body.messages.length === 0 ||
    body.messages.some(
      (message) =>
        !message ||
        !["user", "assistant"].includes(message.role) ||
        typeof message.content !== "string",
    )
  ) {
    return sendError(
      res,
      400,
      "INVALID_MESSAGES",
      "messages must be a non-empty array of user or assistant messages with string content.",
    );
  }

  const { AI_BASE_URL, AI_API_KEY, AI_MODEL } = process.env;
  if (!AI_BASE_URL || !AI_API_KEY || !AI_MODEL) {
    return sendError(
      res,
      500,
      "AI_NOT_CONFIGURED",
      "The AI service is not configured on the server.",
    );
  }

  let aiResponse;
  try {
    aiResponse = await fetch(
      `${AI_BASE_URL.replace(/\/+$/, "")}/chat/completions`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${AI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: AI_MODEL,
          messages: [systemMessage, ...body.messages],
        }),
      },
    );
  } catch {
    return sendError(
      res,
      502,
      "AI_REQUEST_FAILED",
      "The AI service could not be reached.",
    );
  }

  if (!aiResponse.ok) {
    return sendError(
      res,
      502,
      "AI_REQUEST_FAILED",
      "The AI service returned an error.",
    );
  }

  let result;
  try {
    result = await aiResponse.json();
  } catch {
    return sendError(
      res,
      502,
      "AI_INVALID_RESPONSE",
      "The AI service returned an unreadable response.",
    );
  }

  const reply = result?.choices?.[0]?.message?.content;
  if (typeof reply !== "string") {
    return sendError(
      res,
      502,
      "AI_INVALID_RESPONSE",
      "The AI service response did not contain a reply.",
    );
  }

  return res.status(200).json({ reply });
}
