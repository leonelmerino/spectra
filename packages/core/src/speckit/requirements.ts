import type { Check, Feature, TraceNode } from '../model/graph.ts';

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Repository Requirements R1–R5 (spec.md, FR-017). */
export function evaluateChecks(
  features: Feature[],
  nodes: TraceNode[],
  codeFiles: number,
  constitution: { principles: number; checks: number } = { principles: 0, checks: 0 },
): Check[] {
  const checks: Check[] = [
    {
      id: 'R1',
      met: features.length > 0,
      detail: features.length
        ? `${plural(features.length, 'feature')} under specs/`
        : 'No feature folders found. Spectra expects specs/NNN-short-name/ folders.',
    },
  ];

  for (const f of features) {
    const count = (kind: TraceNode['kind']) => nodes.filter((n) => n.featureId === f.id && n.kind === kind).length;
    const stories = count('story');
    const reqs = count('requirement');
    const crits = count('criterion');
    const scen = count('scenario');
    const tasks = nodes.filter((n) => n.featureId === f.id && n.kind === 'task');
    const tagged = tasks.filter((t) => t.attrs.storyRef).length;

    checks.push({
      id: 'R2',
      featureId: f.id,
      met: stories > 0,
      detail: !f.artifacts.spec
        ? 'No spec.md'
        : stories
          ? plural(stories, 'user story', 'user stories')
          : 'spec.md has no "### User Story N - Title (P1)" headings',
    });

    const missing = [reqs ? null : 'requirements (FR-###)', crits ? null : 'success criteria (SC-###)', scen ? null : 'Given/When/Then scenarios'].filter(Boolean);
    checks.push({
      id: 'R3',
      featureId: f.id,
      met: missing.length === 0,
      detail:
        `${plural(reqs, 'requirement')}, ${plural(crits, 'success criterion', 'success criteria')}, ${plural(scen, 'scenario')}` +
        (missing.length ? `. Missing: ${missing.join(', ')}` : ''),
    });

    checks.push({
      id: 'R4',
      featureId: f.id,
      met: tasks.length > 0 && tagged > 0,
      detail: !f.artifacts.tasks
        ? 'No tasks.md: no explicit links, only inferred ones'
        : `${plural(tasks.length, 'task')}, ${tagged} tagged with a user story` +
          (tagged ? '' : ': no explicit links to stories'),
    });
  }

  checks.push({
    id: 'R5',
    met: codeFiles > 0,
    detail: codeFiles ? plural(codeFiles, 'code file') : 'No code files: only the specification can be shown',
  });
  checks.push({
    id: 'R6',
    met: constitution.principles > 0 && constitution.checks > 0,
    detail: !constitution.principles
      ? 'No principles in .specify/memory/constitution.md: no constitution axis'
      : `${plural(constitution.principles, 'principle')}, ${constitution.checks} of ${features.length} features with a Constitution Check`,
  });
  return checks;
}
