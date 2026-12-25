/**
 * Avatar Utilities & Validation
 * Prevents custom avatars from being overwritten by uninitialized/stale database defaults.
 */

export function isDefaultAvatar(av) {
  if (!av || typeof av !== 'object') return true;
  if (av.isCustomized === true) return false;

  // 1. Initial user / registration default: skin #F3CFB6, short hair, #3E2723, sweater, #A8B9A0
  const isDefaultUser = (
    (!av.skin || av.skin === '#F3CFB6') &&
    av.hairStyle === 'short' &&
    av.outfit === 'sweater' &&
    (!av.hairColor || av.hairColor === '#3E2723') &&
    (!av.outfitColor || av.outfitColor === '#A8B9A0') &&
    (!av.accessory || av.accessory === 'none')
  );

  // 2. Initial partner default: skin #FDDFCA, wavy hair, #6D4C41, cardigan, #34445C
  const isDefaultPartner = (
    (!av.skin || av.skin === '#FDDFCA') &&
    av.hairStyle === 'wavy' &&
    av.outfit === 'cardigan' &&
    (!av.hairColor || av.hairColor === '#6D4C41') &&
    (!av.outfitColor || av.outfitColor === '#34445C') &&
    (!av.accessory || av.accessory === 'glasses')
  );

  // 3. Pending partner default: skin #FDDFCA, short hair, #4A3B32, sweater, #C4D4C0
  const isDefaultPending = (
    (!av.skin || av.skin === '#FDDFCA') &&
    av.hairStyle === 'short' &&
    av.outfit === 'sweater' &&
    (!av.hairColor || av.hairColor === '#4A3B32') &&
    (!av.outfitColor || av.outfitColor === '#C4D4C0') &&
    (!av.accessory || av.accessory === 'none')
  );

  return Boolean(isDefaultUser || isDefaultPartner || isDefaultPending);
}
