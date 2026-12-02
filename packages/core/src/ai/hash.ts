// Request identity for result reuse (research.md R6). crypto.subtle exists in browsers and in Node.

/** SHA-256 (hex) of the exact input of an AI request: model, system prompt and user message. */
export async function hashInput(model: string, system: string, user: string): Promise<string> {
  const data = new TextEncoder().encode(JSON.stringify([model, system, user]));
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
