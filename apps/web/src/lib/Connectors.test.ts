import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import Connectors from './Connectors.svelte';

describe('Connectors', () => {
  it('draws one edge per pair whose two ends are on screen, with its classes', async () => {
    const container = document.createElement('div');
    for (const id of ['principle:a', '004', '004/US1', '004/T001']) {
      const el = document.createElement('div');
      el.dataset.nodeId = id;
      container.appendChild(el);
    }
    document.body.appendChild(container);
    const { container: out } = render(Connectors, {
      container,
      edges: [
        { from: 'principle:a', to: '004', cls: 'pass' },
        { from: '004/US1', to: '004/T001', cls: 'story hl' },
        { from: '004/US2', to: '004/T009' },
      ],
    });
    await Promise.resolve();
    const paths = out.querySelectorAll('path.edge');
    expect(paths).toHaveLength(2);
    expect(out.querySelector('path.edge[data-from="principle:a"][data-to="004"]')).toHaveClass('pass');
    expect(out.querySelector('path.edge[data-from="004/US1"]')).toHaveClass('hl');
  });
});
