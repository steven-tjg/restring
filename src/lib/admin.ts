export const ADMIN_UID = 'EEYzpGZKpgPO7RdKJDJICPDlTeB3';

export function isAdmin(uid: string | null | undefined): boolean {
  return uid === ADMIN_UID;
}
