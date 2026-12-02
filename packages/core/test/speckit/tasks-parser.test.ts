import { describe, expect, it } from 'vitest';
import { parseTasks } from '../../src/speckit/tasks-parser.ts';

const path = 'specs/004-x/tasks.md';

describe('parseTasks', () => {
  it('reads id, done, parallel mark, story tag, phase and line', () => {
    const text = [
      '## Phase 1: Setup',
      '- [X] T001 [P] Create backend/src/server.js',
      '- [ ] T018 [P] [US1] Create search function in backend/src/services/storage.js',
      '## Phase 3: User Story 2',
      '- [x] T002b Add Swashbuckle to src/Relego.Server/Relego.Server.csproj',
      '- [X] T102A Set default JWT TTL',
    ].join('\n');
    const { nodes } = parseTasks(path, text, '004');
    expect(nodes.map((n) => [n.id, n.attrs.done, n.attrs.parallel, n.attrs.storyRef, n.attrs.phase, n.loc!.line])).toEqual([
      ['004/T001', true, true, null, 'Phase 1: Setup', 2],
      ['004/T018', false, true, 'US1', 'Phase 1: Setup', 3],
      ['004/T002b', true, false, null, 'Phase 3: User Story 2', 5],
      ['004/T102A', true, false, null, 'Phase 3: User Story 2', 6],
    ]);
    expect(nodes[1]!.text).toBe('Create search function in backend/src/services/storage.js');
  });

  it('extracts named file paths, expanding brace groups and ignoring routes, URLs and namespaces', () => {
    const text = [
      '- [X] T001 Create backend directory structure: backend/src/{models,services,api}, backend/data/{backups}',
      '- [X] T002 Move files from src/Relego.Core/Models/ to src/Relego.Server/Models/: Author.cs, Book.cs. Update `Relego.Core.Models`.',
      '- [X] T003 Register in `src/Relego.Server/Program.cs`; Swagger at `/swagger/v1/swagger.json`, docs at https://example.com/a/b.html (e.g. see README.md).',
    ].join('\n');
    const { nodes } = parseTasks(path, text, '004');
    expect(nodes.map((n) => n.attrs.paths)).toEqual([
      ['backend/src/models', 'backend/src/services', 'backend/src/api', 'backend/data/backups'],
      ['src/Relego.Core/Models/', 'src/Relego.Server/Models/', 'Author.cs', 'Book.cs'],
      ['src/Relego.Server/Program.cs', 'README.md'],
    ]);
  });

  it('reports checkbox lines without a task id and duplicate ids', () => {
    const text = ['- [ ] Something to do', '- [X] T001 A', '- [X] T001 B'].join('\n');
    const { nodes, unparsed } = parseTasks(path, text, '004');
    expect(nodes.map((n) => n.id)).toEqual(['004/T001']);
    expect(unparsed.map((u) => [u.line, u.reason])).toEqual([
      [1, 'checkbox without a task id'],
      [3, 'duplicate id T001'],
    ]);
  });
});
