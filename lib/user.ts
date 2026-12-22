/** Client-safe helpers for rendering a session's public profile. */

export function displayName(user: { username: string; globalName: string | null }): string {
  return user.globalName?.trim() || user.username;
}

export function discordAvatarUrl(
  user: { id: string; avatar: string | null },
  size: 64 | 128 | 256 | 512 = 128,
): string {
  if (user.avatar) {
    const extension = user.avatar.startsWith("a_") ? "gif" : "png";
    return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${extension}?size=${size}`;
  }
  let index = 0;
  try {
    index = Number((BigInt(user.id) >> 22n) % 6n);
  } catch {
    index = 0;
  }
  return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}
