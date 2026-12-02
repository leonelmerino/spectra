// Prompt and output schema for AI-inferred links (research.md R3, R4; contracts/ai-output.schema.json).

/** Mirror of specs/002-ai-inferred-links/contracts/ai-output.schema.json (checked by a test). */
export const AI_OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['links', 'discarded'],
  properties: {
    links: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['element', 'file', 'confidence', 'line', 'reason'],
        properties: {
          element: { type: 'string' },
          file: { type: 'string' },
          confidence: { type: 'number' },
          line: { type: 'integer' },
          reason: { type: 'string' },
        },
      },
    },
    discarded: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['element', 'file', 'reason'],
        properties: {
          element: { type: 'string' },
          file: { type: 'string' },
          reason: { type: 'string' },
        },
      },
    },
  },
} as const;

export const SYSTEM_PROMPT = `You trace a software specification to the code that was built from it.

You receive elements of one feature's specification (a user story, its functional requirements and its success criteria), candidate source files with line-numbered excerpts, and the links a name-matching heuristic proposed.

For each element, decide which candidate files implement it or test it. A file belongs to an element when it contains behavior, routes, data or tests that the element asks for. Sharing a word is not enough.

- In "links", list every element-to-file link you are confident in, including confirmed name-matching links and links the heuristic missed. Give a confidence from 0 to 1, the line number of the excerpt line that best shows the link, and a reason of one sentence that names the concrete code.
- In "discarded", list each name-matching link you reject, with a reason of one sentence.
- Use only the ids given (E1, F1, ...). Do not invent files or elements. If no candidate fits an element, leave it without links.`;

export interface RenderInput {
  feature: { id: string; title: string };
  story: { label: string; title: string } | null;
  elements: { shortId: string; kind: string; label: string; text: string }[];
  candidates: { shortId: string; path: string; fromTasks: boolean; lines: number; excerpt: { line: number; text: string }[] }[];
  nameLinks: { element: string; file: string }[];
}

export function renderUser(r: RenderInput): string {
  const out: string[] = [];
  out.push(`Feature ${r.feature.id}: ${r.feature.title}`);
  out.push(r.story ? `Story: ${r.story.label} ${r.story.title}` : 'No story: requirements and criteria not assigned to a story');
  out.push('', 'Elements:');
  for (const e of r.elements) out.push(`${e.shortId} [${e.kind} ${e.label}] ${e.text}`);
  out.push('', 'Candidate files:');
  for (const c of r.candidates) {
    out.push('', `${c.shortId} ${c.path} (${c.lines} lines${c.fromTasks ? '; named by a task of this story' : ''})`);
    let prev = 0;
    for (const x of c.excerpt) {
      if (prev && x.line > prev + 1) out.push('…');
      out.push(`${x.line}| ${x.text}`);
      prev = x.line;
    }
  }
  out.push('', 'Name-matching links to review:');
  if (!r.nameLinks.length) out.push('none');
  for (const l of r.nameLinks) out.push(`${l.element} -> ${l.file}`);
  return out.join('\n');
}
