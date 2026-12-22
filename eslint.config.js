// ESLint flat config. eslint-config-expo carries the React Native and
// React Hooks rules; eslint-config-prettier goes last so formatting rules
// never fight Prettier.

const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');

module.exports = [
  ...expoConfig,
  prettierConfig,
  {
    ignores: [
      'node_modules/**',
      '.expo/**',
      'dist/**',
      'web/**', // static site, not part of the app build
      'coverage/**',
    ],
  },
  {
    // The purity boundary from CLAUDE.md, enforced rather than trusted.
    //
    // Previously this had no `files` scope at all, which looked fine only
    // because nothing imported Supabase yet; the first data-access code made it
    // reject lib/supabase.ts itself. It belongs on the schedule math, which has
    // to stay callable from an Edge Function and the SQL availability path
    // where React and the Supabase client cannot go.
    files: ['features/schedule/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/lib/supabase', '@supabase/*', 'react', 'react-native', 'expo*'],
              message:
                'features/schedule must stay pure: no I/O, no React, no Supabase. It runs in an Edge Function and the SQL availability path too. Data comes in as arguments — see CLAUDE.md.',
            },
          ],
        },
      ],
    },
  },
  {
    // Calendar views render data; they never fetch it.
    files: ['components/calendar/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/lib/supabase', '@supabase/*'],
              message: 'Calendar views take data as props, not from Supabase — see CLAUDE.md.',
            },
          ],
        },
      ],
    },
  },
];
