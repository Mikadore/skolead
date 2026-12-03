import nextCoreWebVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'
import prettier from 'eslint-config-prettier'

const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    rules: {
      '@typescript-eslint/ban-ts-comment': 'warn',
      '@typescript-eslint/no-empty-object-type': 'warn',
      // Application code must avoid `any`; keeps generated vendor code honest.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          vars: 'all',
          args: 'after-used',
          ignoreRestSiblings: false,
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^(_|ignore)',
        },
      ],
    },
  },
  {
    ignores: [
      '.next/',
      'node_modules/',
      'next-env.d.ts',
      // Generated artifacts owned by Payload's CLI.
      'src/payload-types.ts',
      'src/app/(payload)/admin/importMap.js',
      'src/migrations/**',
      'public/**',
      // Hackathon datasets and docs are out of scope for linting.
      'data/**',
      'docs/**',
      // Test tooling output.
      'test-results/**',
      'playwright-report/**',
      'playwright/.auth/**',
    ],
  },
  {
    // Playwright's fixture pattern destructures a `use` callback parameter,
    // which the react-hooks rule misreads as conditional hook usage.
    files: ['tests/browser/**'],
    rules: {
      'react-hooks/rules-of-hooks': 'off',
    },
  },
  // Prettier is the single source of truth for formatting.
  prettier,
]

export default eslintConfig
