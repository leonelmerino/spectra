import type { TraceNode, Unparsed } from '../model/graph.ts';

const STORY = /^#{2,4}\s+User Story\s+(\d+)\s*[-—–:]\s*(.+?)\s*\((?:Priority:\s*)?(P\d+)\)\s*$/;
const STORY_LIKE = /^#{2,4}\s+User Story\b/i;
const ID_ITEM = /^\s*[-*]\s+(?:\*\*)?((?:FR|NFR|SC)-\d+(?:-\d+)?[a-zA-Z]?)\b(.*)$/;
const TOP_ITEM = /^[-*]\s+\S/;
const SCENARIO = /^\s*\d+\.\s+(.*\bgiven\b.*)$/i;
const GWT = /given\s+(.*?),?\s+when\s+(.*?),?\s+then\s+(.*)$/i;
const HEADING = /^(#{1,6})\s+(.*)$/;
const STATUS = /^\*\*Status\*\*\s*:\s*(.+?)\s*$/;

export interface ParsedSpec {
  title: string | null;
  /** The `**Status**:` line, e.g. "Complete (2026-12-02)" or "Withdrawn (2026-12-02)" (feature 017) */
  status: string | null;
  nodes: TraceNode[];
  unparsed: Unparsed[];
}

type Section = 'requirements' | 'criteria' | 'other';

function sectionOf(heading: string): Section {
  if (/success criteria|measurable outcomes/i.test(heading)) return 'criteria';
  if (/requirements/i.test(heading)) return 'requirements';
  return 'other';
}

const stripBold = (s: string) => s.replace(/\*\*/g, '').trim();

/** Line-based, tolerant parser for a Spec Kit spec.md (research.md R3). */
export function parseSpec(path: string, text: string, featureId: string): ParsedSpec {
  const nodes: TraceNode[] = [];
  const unparsed: Unparsed[] = [];
  const seen = new Set<string>();
  let title: string | null = null;
  let status: string | null = null;
  let section: Section = 'other';
  let story: TraceNode | null = null;
  let scenarioCount = 0;

  const report = (line: number, raw: string, reason: string) =>
    unparsed.push({ path, line, text: raw.trim(), reason });
  const add = (node: TraceNode, line: number, raw: string, localId: string) => {
    if (seen.has(node.id)) {
      report(line, raw, `duplicate id ${localId}`);
      return false;
    }
    seen.add(node.id);
    nodes.push(node);
    return true;
  };

  text.split(/\r?\n/).forEach((raw, i) => {
    const line = i + 1;

    if (title === null && raw.startsWith('# ')) {
      title = raw.replace(/^#\s+(Feature Specification:\s*)?/, '').trim();
    }

    const st = STATUS.exec(raw);
    if (status === null && st) status = st[1]!.trim();

    const s = STORY.exec(raw);
    if (s) {
      const localId = `US${s[1]}`;
      const node: TraceNode = {
        id: `${featureId}/${localId}`,
        kind: 'story',
        featureId,
        label: s[2]!.trim(),
        text: s[2]!.trim(),
        loc: { path, line },
        attrs: { priority: s[3], number: Number(s[1]) },
      };
      story = add(node, line, raw, localId) ? node : null;
      scenarioCount = 0;
      section = 'other';
      return;
    }
    if (STORY_LIKE.test(raw)) {
      report(line, raw, 'story heading without a recognizable number, title and priority');
      story = null;
      return;
    }

    const h = HEADING.exec(raw);
    if (h) {
      if (h[1]!.length <= 3) story = null;
      section = sectionOf(h[2]!);
      return;
    }

    if (story) {
      const sc = SCENARIO.exec(raw);
      if (sc) {
        scenarioCount += 1;
        const body = stripBold(sc[1]!);
        const gwt = GWT.exec(body);
        nodes.push({
          id: `${story.id}/AS${scenarioCount}`,
          kind: 'scenario',
          featureId,
          label: body,
          text: body,
          loc: { path, line },
          attrs: gwt ? { given: gwt[1]!.trim(), when: gwt[2]!.trim(), then: gwt[3]!.trim() } : {},
        });
        return;
      }
    }

    const item = ID_ITEM.exec(raw);
    if (item) {
      const localId = item[1]!;
      const body = item[2]!.replace(/^\**\s*[:.\-–—]?\s*/, '').trim();
      const isCriterion = localId.startsWith('SC-');
      add(
        {
          id: `${featureId}/${localId}`,
          kind: isCriterion ? 'criterion' : 'requirement',
          featureId,
          label: localId,
          text: body,
          loc: { path, line },
          attrs: isCriterion ? {} : { nonFunctional: localId.startsWith('NFR-') },
        },
        line,
        raw,
        localId,
      );
      return;
    }

    if (TOP_ITEM.test(raw)) {
      if (section === 'requirements') report(line, raw, 'list item in a requirements section without an FR/NFR id');
      else if (section === 'criteria') report(line, raw, 'list item in a success criteria section without an SC id');
    }
  });

  return { title, status, nodes, unparsed };
}
