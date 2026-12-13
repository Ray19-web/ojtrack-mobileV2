const assert = require('node:assert/strict');
const test = require('node:test');
const { createClearedSessionState, createRequestGeneration } = require('./sessionLifecycle');

test('session cleanup resets auth, navigation, tab, and workspace state', () => {
  const cleared = createClearedSessionState();

  assert.deepEqual(cleared, {
    session: null,
    stack: [],
    tab: 'home',
    store: {},
  });
  assert.notStrictEqual(cleared.stack, createClearedSessionState().stack);
  assert.notStrictEqual(cleared.store, createClearedSessionState().store);
});

test('cleanup invalidates in-flight profile and workspace requests', () => {
  const requests = createRequestGeneration();
  const profileRequest = requests.begin();
  const workspaceRequest = requests.begin();

  requests.invalidate();

  assert.equal(requests.isCurrent(profileRequest), false);
  assert.equal(requests.isCurrent(workspaceRequest), false);
});

test('only the newest session request remains current', () => {
  const requests = createRequestGeneration();
  const oldRequest = requests.begin();
  const currentRequest = requests.begin();

  assert.equal(requests.isCurrent(oldRequest), false);
  assert.equal(requests.isCurrent(currentRequest), true);
});
