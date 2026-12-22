export function reserveBotSlot(activeSlots, limit = 10) {
  if (activeSlots.size >= limit) return null;
  const slot = Symbol("bot-match");
  activeSlots.add(slot);
  return slot;
}

export function releaseBotSlot(activeSlots, slot) {
  return activeSlots.delete(slot);
}
