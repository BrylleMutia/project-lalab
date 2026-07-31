import {
  deterministicSafetyResponse,
  hasImmediateSafetyRisk,
  validateCoachMessage,
} from '@/domain/coach';

describe('Coach safety boundary', () => {
  it('routes obvious immediate danger away from ordinary generation', () => {
    expect(hasImmediateSafetyRisk('I am afraid for my life and cannot leave')).toBe(true);
    expect(deterministicSafetyResponse).toContain('leave the interaction');
    expect(deterministicSafetyResponse).not.toContain('confront');
  });

  it('does not block ordinary disagreement language', () => {
    expect(hasImmediateSafetyRisk('We disagreed about plans and I want to speak calmly.')).toBe(false);
  });

  it('enforces the 4,000 character client contract', () => {
    expect(validateCoachMessage('  help me think  ')).toBe('help me think');
    expect(() => validateCoachMessage('x'.repeat(4001))).toThrow('4,000');
  });
});
