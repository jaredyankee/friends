// jest-expo provides the React Native transform and module mapping.
//
// No `roots`: listing directories breaks the moment one of them does not exist
// yet (features/ arrives with the schedule math), and jest discovers tests from
// rootDir perfectly well on its own.
module.exports = {
  preset: 'jest-expo',
  testPathIgnorePatterns: ['/node_modules/', '/web/', '/dist/', '/.expo/'],
  collectCoverageFrom: ['features/**/*.{ts,tsx}', 'components/**/*.{ts,tsx}'],
};
