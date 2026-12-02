import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { csharpDependencies } from '../../src/deps/csharp.ts';
import { fixtureSource } from '../helpers/fs-source.ts';

describe('csharpDependencies', () => {
  const code = [
    {
      path: 'Web/Endpoints.cs',
      content: '﻿using System;\nusing App.Data;\n\nnamespace App.Web;\n\npublic static class Endpoints\n{\n    static void Map(UserRepository repo, Other o) { }\n}',
    },
    { path: 'Data/UserRepository.cs', content: 'namespace App.Data\n{\n    public class UserRepository { Thing t; }\n}' },
    { path: 'Data/Thing.cs', content: 'namespace App.Data;\npublic record Thing(int Id);' },
    { path: 'Data/Sub/Helper.cs', content: 'namespace App.Data.Sub;\npublic interface IHelper { Thing Get(); }' },
    { path: 'Other/Other.cs', content: 'namespace App.Other;\npublic enum Other { A }' },
  ];

  it('links a file to the files declaring the types it uses from its own, enclosing or imported namespaces', () => {
    const pairs = csharpDependencies(code).map((l) => [l.from.slice(5), l.to.slice(5), l.matched]);
    expect(pairs).toEqual(
      expect.arrayContaining([
        ['Web/Endpoints.cs', 'Data/UserRepository.cs', ['UserRepository']],
        ['Data/UserRepository.cs', 'Data/Thing.cs', ['Thing']],
        ['Data/Sub/Helper.cs', 'Data/Thing.cs', ['Thing']],
      ]),
    );
    expect(pairs).toHaveLength(3);
  });

  it('uses the first usage line as evidence and produces derived imports links', () => {
    const [l] = csharpDependencies(code).filter((x) => x.from === 'file:Web/Endpoints.cs');
    expect(l).toMatchObject({ kind: 'imports', provenance: 'derived' });
    expect(l!.evidence).toEqual([{ path: 'Web/Endpoints.cs', line: 8, excerpt: 'static void Map(UserRepository repo, Other o) { }' }]);
  });

  it('finds relego endpoint → repository and contract dependencies', async () => {
    const g = await analyze(fixtureSource('relego'));
    const from = 'file:src/Relego.Server/Endpoints/SyncEndpoints.cs';
    const to = g.links.filter((l) => l.kind === 'imports' && l.from === from).map((l) => l.to);
    expect(to).toEqual(
      expect.arrayContaining([
        'file:src/Relego.Server/Data/SyncRepository.cs',
        'file:src/Relego.Server/Data/UserRepository.cs',
        'file:src/Relego.Core/Contracts/SyncRequest.cs',
      ]),
    );
  });
});
