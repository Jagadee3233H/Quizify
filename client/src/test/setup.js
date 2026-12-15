// Vitest test setup for Quizify
// Can add global mocks, configurations, etc.

// Example: globalThis.matchMedia polyfill for jsdom
globalThis.matchMedia = globalThis.matchMedia || function() {
  return {
    matches: false,
    addListener: function() {},
    removeListener: function() {},
  };
};