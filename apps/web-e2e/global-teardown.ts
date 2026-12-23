import { deleteTestEmails } from './support/mailpit';

/** Removes the emails these tests sent from the development Mailpit; other emails are kept. */
export default async function globalTeardown(): Promise<void> {
  await deleteTestEmails();
}
