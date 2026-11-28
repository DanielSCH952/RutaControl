export function expectDomainError(
  action: () => void,
  expected: Record<string, unknown>,
): void {
  let thrown: unknown;
  try {
    action();
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toMatchObject(expected);
}
