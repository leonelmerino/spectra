import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import OpenRepo from './OpenRepo.svelte';

describe('OpenRepo', () => {
  it('opens a valid GitHub URL', async () => {
    const onurl = vi.fn();
    render(OpenRepo, { busy: false, onurl, onfolder: vi.fn() });
    await fireEvent.input(screen.getByLabelText('GitHub repository URL'), {
      target: { value: '  https://github.com/krusty93/relego  ' },
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(onurl).toHaveBeenCalledWith('https://github.com/krusty93/relego');
  });

  it('explains an invalid URL without opening it', async () => {
    const onurl = vi.fn();
    render(OpenRepo, { busy: false, onurl, onfolder: vi.fn() });
    await fireEvent.input(screen.getByLabelText('GitHub repository URL'), { target: { value: 'https://gitlab.com/a/b' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(onurl).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Not a GitHub repository URL');
  });

  it('hands over the files of a picked folder', async () => {
    const onfolder = vi.fn();
    render(OpenRepo, { busy: false, onurl: vi.fn(), onfolder });
    const input = screen.getByLabelText('Local folder') as HTMLInputElement;
    expect(input).toHaveAttribute('webkitdirectory');
    const file = new File(['x'], 'spec.md');
    await fireEvent.change(input, { target: { files: [file] } });
    expect(onfolder).toHaveBeenCalledWith([file]);
  });

  it('shows the loading error it is given and disables actions while busy', () => {
    render(OpenRepo, { busy: true, error: 'GitHub limits anonymous requests', onurl: vi.fn(), onfolder: vi.fn() });
    expect(screen.getByRole('alert')).toHaveTextContent('GitHub limits anonymous requests');
    expect(screen.getByRole('button', { name: 'Open' })).toBeDisabled();
  });
});
