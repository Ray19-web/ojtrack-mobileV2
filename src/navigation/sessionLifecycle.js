function createRequestGeneration() {
  let generation = 0;

  return {
    begin() {
      generation += 1;
      return generation;
    },
    invalidate() {
      generation += 1;
      return generation;
    },
    isCurrent(request) {
      return request === generation;
    },
  };
}

function createClearedSessionState() {
  return {
    session: null,
    stack: [],
    tab: 'home',
    store: {},
  };
}

module.exports = { createClearedSessionState, createRequestGeneration };
