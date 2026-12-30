import { describe, expect, it, render } from '@/test/tools';
import { AppFooter } from './app-footer';

describe('AppFooter', () => {
  it('renders open-source GitHub, LinkedIn, author site, and MIT license links', async () => {
    const screen = await render(<AppFooter />);

    const githubLink = screen.getByRole('link', { name: /github/i });
    const linkedinLink = screen.getByRole('link', { name: /linkedin/i });
    const authorLink = screen.getByRole('link', { name: /alvarogfn\.site/i });
    const licenseLink = screen.getByRole('link', { name: /mit/i });

    await expect
      .element(githubLink)
      .toHaveAttribute('href', 'https://github.com/alvarogfn/gerenciador-de-curriculos');
    await expect
      .element(linkedinLink)
      .toHaveAttribute('href', 'https://www.linkedin.com/in/alvarogfn/');
    await expect.element(authorLink).toHaveAttribute('href', 'https://alvarogfn.site');
    await expect
      .element(licenseLink)
      .toHaveAttribute(
        'href',
        'https://github.com/alvarogfn/gerenciador-de-curriculos/blob/main/LICENSE',
      );
  });
});
