import { type Page, expect, test } from '@playwright/test';
import { confirmationLink, testEmail } from '../support/mailpit';
import { expectNoHorizontalScroll } from '../support/screen';

const PASSWORD = 'a long e2e passphrase';

interface Copy {
  createAccount: string;
  signUpTitle: string;
  role: string;
  fullName: string;
  email: string;
  phone: string;
  password: string;
  submit: string;
  checkInboxTitle: string;
  confirmedTitle: string;
  signIn: string;
  greeting: string;
  roleEyebrow: string;
  signOut: string;
}

/**
 * Ionic keeps earlier pages in the DOM for back navigation, and hides them when the page transition ends.
 * Waits for that, so the next action only finds the page on screen.
 */
async function expectHeading(page: Page, text: string): Promise<void> {
  await expect(page.locator('ion-router-outlet > .ion-page:not(.ion-page-hidden)')).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 1, name: text, exact: true })).toBeVisible();
}
const field = (page: Page, label: string) =>
  page.getByLabel(label, { exact: true }).filter({ visible: true });

async function signUp(page: Page, copy: Copy, email: string, name: string): Promise<void> {
  await page.goto('/');
  await expect(page).toHaveURL(/\/welcome$/);
  await expectNoHorizontalScroll(page);

  // With routerLink, Ionic renders the Welcome buttons as links.
  await page.getByRole('link', { name: copy.createAccount, exact: true }).click();
  await expectHeading(page, copy.signUpTitle);
  await expectNoHorizontalScroll(page);

  await page.getByRole('radio', { name: copy.role }).click();
  await field(page, copy.fullName).fill(name);
  await field(page, copy.email).fill(email);
  await field(page, copy.phone).fill('+237 6 00 00 00 01');
  await field(page, copy.password).fill(PASSWORD);
  await page.getByRole('button', { name: copy.submit, exact: true }).click();

  await expect(page).toHaveURL(/\/verify-email$/);
  await expectHeading(page, copy.checkInboxTitle);
  await expect(page.getByText(email)).toBeVisible();
  await expectNoHorizontalScroll(page);
}

async function confirmAndSignIn(page: Page, copy: Copy, email: string): Promise<void> {
  await page.goto(await confirmationLink(email));
  await expectHeading(page, copy.confirmedTitle);
  await expect(page).toHaveURL(/\/verify-email$/);
  await expectNoHorizontalScroll(page);

  await page.getByRole('button', { name: copy.signIn, exact: true }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await expectHeading(page, copy.signIn);
  await expect(field(page, copy.email)).toHaveValue(email);
  await expectNoHorizontalScroll(page);

  await field(page, copy.password).fill(PASSWORD);
  await page.getByRole('button', { name: copy.signIn, exact: true }).click();
  await expect(page).toHaveURL(/\/home$/);
}

async function expectHomeThenSignOut(page: Page, copy: Copy): Promise<void> {
  await expectHeading(page, copy.greeting);
  await expect(page.locator('.vb-eyebrow')).toHaveText(copy.roleEyebrow);
  await expectNoHorizontalScroll(page);

  await page.getByRole('button', { name: copy.signOut, exact: true }).click();
  await expect(page).toHaveURL(/\/welcome$/);
}

const english: Copy = {
  createAccount: 'Create an account',
  signUpTitle: 'Create your account',
  role: 'I’m a founder',
  fullName: 'Full name',
  email: 'Email',
  phone: 'Phone number',
  password: 'Password',
  submit: 'Create account',
  checkInboxTitle: 'Check your inbox',
  confirmedTitle: 'Your email is confirmed',
  signIn: 'Sign in',
  greeting: 'Hello, Test Founder',
  roleEyebrow: 'Founder',
  signOut: 'Sign out',
};

test('an English founder signs up, confirms, signs in and signs out', async ({ page }) => {
  const email = testEmail('founder');

  await signUp(page, english, email, 'Test Founder');
  await confirmAndSignIn(page, english, email);
  await expectHomeThenSignOut(page, english);
});

test.describe('in French', () => {
  test.use({ locale: 'fr-FR' });

  const french: Copy = {
    createAccount: 'Créer un compte',
    signUpTitle: 'Créez votre compte',
    role: 'Je suis investisseur',
    fullName: 'Nom complet',
    email: 'E-mail',
    phone: 'Numéro de téléphone',
    password: 'Mot de passe',
    submit: 'Créer le compte',
    checkInboxTitle: 'Vérifiez votre boîte mail',
    confirmedTitle: 'Votre adresse e-mail est confirmée',
    signIn: 'Se connecter',
    greeting: 'Bonjour Test Investor',
    roleEyebrow: 'Investisseur',
    signOut: 'Se déconnecter',
  };

  test('an investor signs up, confirms, signs in and signs out', async ({ page }) => {
    const email = testEmail('investor');

    await signUp(page, french, email, 'Test Investor');
    await confirmAndSignIn(page, french, email);
    await expectHomeThenSignOut(page, french);
  });
});

test('signing in before confirming leads back to Check your inbox', async ({ page }) => {
  const email = testEmail('early');
  await signUp(page, english, email, 'Test Founder');

  await page.getByRole('link', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await expectHeading(page, 'Sign in');
  await field(page, 'Email').fill(email);
  await field(page, 'Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();

  await expect(page).toHaveURL(/\/verify-email$/);
  await expectHeading(page, 'Check your inbox');
  await expect(page.getByRole('button', { name: 'I have confirmed my email' })).toBeVisible();
  await expectNoHorizontalScroll(page);

  await page.goto('/home');
  await expect(page).toHaveURL(/\/verify-email$/);
  await expectHeading(page, 'Check your inbox');
});
