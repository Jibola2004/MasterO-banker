import type { Config } from 'jest';
import nextJest from 'next/jest.js';

const createJestConfig = nextJest({
  dir: './', // Provide the path to your Next.js app to load next.config.js and .env files in your test environment
});

const config: Config = {
  coverageProvider: 'v8',
  testEnvironment: 'node', // We are testing backend services, so Node is perfect
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1', // Tell Jest how to read our @/ import aliases
  },
};

export default createJestConfig(config);