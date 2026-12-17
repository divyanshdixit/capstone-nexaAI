function buildPrompt(customerMessage) {
  return `
Analyze the customer message below.

Return exactly one JSON object with these keys:
{
  "category": "Billing | Delivery | Technical | Other",
  "urgency": "Low | Medium | High",
  "summary": "string",
  "facts": ["string"],
  "missingInformation": ["string"],
  "suggestedReply": "string"
}

Rules:
- Keep the summary concise.
- Include only facts stated or directly supported by the message.
- List missing details that would help the support team follow up.
- Do not include Markdown fences or commentary around the JSON.

<customer_message>
${customerMessage}
</customer_message>
`;
}

function validateTicketResult(result) {
  const categories = ["Billing", "Delivery", "Technical", "Other"];
  const urgencies = ["Low", "Medium", "High"];

  if (!result || typeof result !== "object" || Array.isArray(result)) {
    return "Response must be a JSON object.";
  }

  if (!categories.includes(result.category)) {
    return "category is missing or invalid.";
  }

  if (!urgencies.includes(result.urgency)) {
    return "urgency is missing or invalid.";
  }

  if (typeof result.summary !== "string" || !result.summary.trim()) {
    return "summary must be a non-empty string.";
  }

  if (
    !Array.isArray(result.facts) ||
    !result.facts.every((value) => typeof value === "string")
  ) {
    return "facts must be an array of strings.";
  }

  if (
    !Array.isArray(result.missingInformation) ||
    !result.missingInformation.every((value) => typeof value === "string")
  ) {
    return "missingInformation must be an array of strings.";
  }

  if (
    typeof result.suggestedReply !== "string" ||
    !result.suggestedReply.trim()
  ) {
    return "suggestedReply must be a non-empty string.";
  }

  return null;
}

export { buildPrompt, validateTicketResult };