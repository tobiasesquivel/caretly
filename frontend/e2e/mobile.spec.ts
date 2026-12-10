import { expect, test } from '@playwright/test';
import { signIn } from './support';

const tabsByRole = {
  'sofia.martinez@demo.clinica': ['Inicio', 'Turnos', 'Pedir turno', 'Mi historia', 'Mi perfil'],
  'lucia.fernandez@demo.clinica': ['Inicio', 'Turnos', 'Mi agenda', 'Pacientes', 'Mi perfil'],
  'admin@demo.clinica': ['Inicio', 'Turnos', 'Usuarios', 'Informes', 'Configuración'],
};

for (const [email, tabs] of Object.entries(tabsByRole)) {
  test(`the mobile tab bar reaches every page of ${email} and none scrolls sideways`, async ({
    page,
  }) => {
    const width = page.viewportSize()!.width;
    await signIn(page, email);
    const tabBar = page.getByRole('navigation').last();
    for (const tab of tabs) {
      const link = tabBar.getByRole('link', { name: tab, exact: true });
      await link.click();
      await expect(link).toHaveAttribute('aria-current', 'page');
      await expect(page.locator('main h1').first()).toBeVisible();
      await page.waitForLoadState('networkidle');
      const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(pageWidth, `${tab} is wider than the screen`).toBeLessThanOrEqual(width);
    }
  });
}
