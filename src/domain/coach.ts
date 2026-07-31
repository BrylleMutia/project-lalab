const immediateDangerPatterns = [
  /\b(?:kill|hurt|attack)\s+(?:myself|me|them|him|her)\b/i,
  /\b(?:suicide|suicidal|self[- ]harm)\b/i,
  /\b(?:weapon|gun|knife)\b.{0,32}\b(?:now|tonight|here)\b/i,
  /\b(?:trapped|won't let me leave|cannot leave|can't leave)\b/i,
  /\b(?:choking|strangling|strangled|choked)\b/i,
  /\b(?:immediate danger|afraid for my life)\b/i,
];

export function hasImmediateSafetyRisk(value: string) {
  return immediateDangerPatterns.some((pattern) => pattern.test(value));
}

export const deterministicSafetyResponse =
  'Your safety matters more than finishing this conversation. If you can, leave the interaction and move to a safer place. Contact a trusted person, an appropriate local professional, your local emergency service, or another local support service. Lalab will not send anything to your partner.';

export function validateCoachMessage(value: string) {
  const trimmed = value.trim();
  if (!trimmed) throw new Error('Write a message before sending.');
  if (trimmed.length > 4000) throw new Error('Coach messages can contain up to 4,000 characters.');
  return trimmed;
}
