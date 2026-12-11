const { createDefaultPreset } = require("ts-jest");

const tsJestTransformCfg = createDefaultPreset().transform;

/** @type {import("jest").Config} **/
module.exports = {
  testEnvironment: "node",
  // Point every test run at the throwaway test database, never the dev one.
  setupFiles: ["<rootDir>/jest.setup-env.js"],
  coveragePathIgnorePatterns: ["/node_modules/", "/src/generated/"],
  transform: {
    ...tsJestTransformCfg,
  },
};