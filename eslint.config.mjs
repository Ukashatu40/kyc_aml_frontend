import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import jsxA11y from 'eslint-plugin-jsx-a11y';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Accessibility rules at their strictest: this console is a compliance tool.
    // (The plugin itself is already registered by eslint-config-next.)
    rules: {
      ...jsxA11y.flatConfigs.strict.rules,
      // Radio/checkbox cards nest their text two spans deep inside the label.
      'jsx-a11y/label-has-associated-control': ['error', { assert: 'either', depth: 4 }],
    },
  },
  globalIgnores([
    '.next/**',
    'out/**',
    'next-env.d.ts',
    'src/lib/api/schema.d.ts',
    'playwright-report/**',
  ]),
]);
