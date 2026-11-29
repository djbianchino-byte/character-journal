/** Where the app is published. Invite links open the join screen with the code filled in. */
export const SITE_URL = 'https://character-journal-five.vercel.app';

export function inviteLink(code: string) {
  return `${SITE_URL}/join?code=${encodeURIComponent(code)}`;
}
