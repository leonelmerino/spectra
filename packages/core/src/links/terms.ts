// Term extraction for name matching (research.md R4).

const STOPWORDS = new Set(
  (
    // English
    'the and for with from into onto via per are was were been being has have had does did done not nor but ' +
    'any each every all some such than then that this these those there their they them its our your you who ' +
    'which what when where while how why can will would could may might also only other same both either own ' +
    'just like about after before over under between without within through during upon out off yet etc ' +
    // specification boilerplate
    'system must should shall given able ensure allow provide include return api ' +
    // code keywords
    'func function const let var import export package class public private protected static void string ' +
    'int bool boolean true false null nil undefined self async await type interface struct else try catch ' +
    'throw def end namespace using new default case switch break continue'
  ).split(' '),
);

const SYNONYMS = new Map<string, string>();
for (const [canon, forms] of [
  ['create', 'create add post insert'],
  ['delete', 'delete remove del'],
  ['list', 'list browse listing'],
  ['get', 'get retrieve fetch view show read'],
  ['update', 'update edit put patch modify'],
  ['search', 'search find query lookup'],
  ['auth', 'auth authentication authenticate authenticated'],
] as const) {
  for (const f of forms.split(' ')) SYNONYMS.set(f, canon);
}

export function singularize(w: string): string {
  if (w.length <= 3) return w;
  if (w.endsWith('ies') && w.length > 4) return `${w.slice(0, -3)}y`;
  if (w.endsWith('sses')) return w.slice(0, -2);
  if (/(ss|us|is)$/.test(w)) return w;
  if (/(ches|shes|xes)$/.test(w)) return w.slice(0, -2);
  if (w.endsWith('s')) return w.slice(0, -1);
  return w;
}

/** Normalized words of a text: split, lowercased, singular, synonyms merged, stopwords and ids dropped. */
export function words(text: string): string[] {
  const out: string[] = [];
  const split = text.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
  for (const raw of split.split(/[^A-Za-z0-9]+/)) {
    if (raw.length < 3 || /\d/.test(raw)) continue;
    const w = singularize(raw.toLowerCase());
    if (w.length < 3 || STOPWORDS.has(w)) continue;
    out.push(SYNONYMS.get(w) ?? w);
  }
  return out;
}

function normalizeRoute(path: string): string | null {
  const p = path
    .replace(/[?#].*$/, '')
    .replace(/[.,:;]+$/, '')
    .replace(/\{[^}]*\}|<[^>]*>|:[A-Za-z_]\w*/g, '*')
    .replace(/\/+$/, '')
    .toLowerCase();
  return p.length > 1 && p.startsWith('/') ? p : null;
}

function pushRoute(out: string[], path: string | null, method: string | null) {
  if (!path) return;
  for (const t of [`route:${path}`, ...(method ? [`route:${method.toLowerCase()}:${path}`] : [])]) {
    if (!out.includes(t)) out.push(t);
  }
}

/** Route terms from specification text: `POST /categories/{id}` → `route:/categories/*`, `route:post:/categories/*`. */
export function routeTerms(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\b(GET|POST|PUT|PATCH|DELETE)\s+(\/[^\s,;)`'"]*)/g)) pushRoute(out, normalizeRoute(m[2]!), m[1]!);
  return out;
}

const ROUTER_CALL = /\.(?:Map)?(get|post|put|patch|delete|Get|Post|Put|Patch|Delete|HandleFunc|Handle|route|Route)\(\s*["'`](\/[^"'`\s]*)["'`]/g;
const ATTRIBUTE = /\[(?:Http(Get|Post|Put|Patch|Delete)|Route)\(\s*"([^"]*)"/g;
const LITERAL = /["'`](\/[A-Za-z0-9_\-{}:<>/.*]*)["'`]/g;

const METHOD_IN_CALL = /\bhttp\.Method(Get|Post|Put|Patch|Delete)\b|["'`](GET|POST|PUT|PATCH|DELETE)["'`]|\bmethod\s*:\s*["'`](GET|POST|PUT|PATCH|DELETE|get|post|put|patch|delete)["'`]/g;
const PATH_LITERAL = /["'`](\/[A-Za-z0-9_\-{}:<>/.*$]*)/g;

/** Routes called with an explicit method on the same line: `requestJSON(t, http.MethodPost, url+"/auth/login")`, `fetch("/x", { method: "PUT" })` (005 FR-003). */
function httpCallRoutes(out: string[], content: string) {
  for (const line of content.split(/\r?\n/)) {
    const methods = new Set([...line.matchAll(METHOD_IN_CALL)].map((m) => (m[1] ?? m[2] ?? m[3])!.toLowerCase()));
    if (methods.size !== 1) continue;
    const [method] = methods;
    for (const m of line.matchAll(PATH_LITERAL)) pushRoute(out, normalizeRoute(m[1]!.replace(/\$\{[^}]*\}?/g, '*').replace(/\$.*$/, '')), method!);
  }
}

/** Route terms from code: router calls, ASP.NET attributes, HTTP calls with a method, and route-like string literals. */
export function codeRouteTerms(content: string): string[] {
  const out: string[] = [];
  httpCallRoutes(out, content);
  for (const m of content.matchAll(ROUTER_CALL)) {
    const method = /^(get|post|put|patch|delete)$/i.test(m[1]!) ? m[1]! : null;
    pushRoute(out, normalizeRoute(m[2]!), method);
  }
  for (const m of content.matchAll(ATTRIBUTE)) pushRoute(out, normalizeRoute(`/${m[2]!.replace(/^\//, '')}`), m[1] ?? null);
  for (const m of content.matchAll(LITERAL)) pushRoute(out, normalizeRoute(m[1]!), null);
  return out;
}

/** Spec element terms: words weigh 1, routes 3. */
export function specTerms(text: string): Map<string, number> {
  const t = new Map<string, number>();
  for (const w of words(text)) t.set(w, 1);
  for (const r of routeTerms(text)) t.set(r, 3);
  return t;
}

/** Code file terms: path words and routes weigh 3; content words by frequency, 1/3 per use up to 1. */
export function fileTerms(path: string, content: string): Map<string, number> {
  const t = new Map<string, number>();
  const counts = new Map<string, number>();
  for (const w of words(content)) counts.set(w, (counts.get(w) ?? 0) + 1);
  for (const [w, c] of counts) t.set(w, Math.min(c, 3) / 3);
  for (const r of codeRouteTerms(content)) t.set(r, 3);
  for (const w of words(path.replace(/\.[^./]+$/, ''))) t.set(w, 3);
  return t;
}
