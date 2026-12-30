import { ErrorDisplayStrategy, shouldDisplayError } from './error-stack.models';

describe('shouldDisplayError', () => {
  const strategies: ErrorDisplayStrategy[] = [
    'touched',
    'dirty',
    'touched-or-submit',
    'submit',
    'immediate',
  ];

  function state(invalid: boolean, touched: boolean, dirty: boolean) {
    return { invalid: () => invalid, touched: () => touched, dirty: () => dirty };
  }

  it('never displays errors for valid fields', () => {
    for (const strategy of strategies) {
      expect(shouldDisplayError(state(false, true, true), strategy, true)).toBe(false);
    }
  });

  it('shows errors immediately for invalid fields when strategy is immediate', () => {
    expect(shouldDisplayError(state(true, false, false), 'immediate', false)).toBe(true);
  });

  it('requires the field to be touched for the touched strategy', () => {
    expect(shouldDisplayError(state(true, false, false), 'touched', false)).toBe(false);
    expect(shouldDisplayError(state(true, true, false), 'touched', false)).toBe(true);
    expect(shouldDisplayError(state(true, false, false), 'touched', true)).toBe(false);
  });

  it('requires the field to be dirty for the dirty strategy', () => {
    expect(shouldDisplayError(state(true, true, false), 'dirty', false)).toBe(false);
    expect(shouldDisplayError(state(true, false, true), 'dirty', false)).toBe(true);
  });

  it('requires a submission for the submit strategy', () => {
    expect(shouldDisplayError(state(true, true, true), 'submit', false)).toBe(false);
    expect(shouldDisplayError(state(true, false, false), 'submit', true)).toBe(true);
  });

  it('accepts touched or submitted for the touched-or-submit strategy', () => {
    expect(shouldDisplayError(state(true, false, false), 'touched-or-submit', false)).toBe(false);
    expect(shouldDisplayError(state(true, true, false), 'touched-or-submit', false)).toBe(true);
    expect(shouldDisplayError(state(true, false, false), 'touched-or-submit', true)).toBe(true);
  });
});
