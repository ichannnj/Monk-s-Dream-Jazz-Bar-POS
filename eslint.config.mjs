import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
import { fixupPluginRules } from '@eslint/compat';
import reactPlugin from 'eslint-plugin-react';
import reactNativePlugin from 'eslint-plugin-react-native';
import tailwindPlugin from 'eslint-plugin-tailwindcss';

const frontendRestrictedSyntax = [
  {
    selector:
      "JSXOpeningElement > JSXIdentifier[name=/^(div|span|p|button|input|h1|h2|h3|h4|h5|h6|ul|li|ol|form|section|article|nav|aside|header|footer|table|tbody|thead|tr|td|th)$/]",
    message:
      '❌ [React Native Guardrail] Do not use web DOM elements in React Native. Use View, Text, Pressable, TextInput, etc. from "react-native".',
  },
  {
    selector: "CallExpression[callee.object.name='StyleSheet'][callee.property.name='create']",
    message:
      '❌ [NativeWind Guardrail] StyleSheet.create is prohibited. Use NativeWind className utilities instead.',
  },
  {
    selector:
      'Literal[value=/\\b(?:bg|text|border|ring|from|to|via|fill|stroke|divide|outline|decoration|accent|caret|shadow)-(?:jazz|wine)-/]',
    message:
      '❌ [Velvet Ledger Guardrail] Legacy jazz-* and wine-* color tokens are prohibited. Use Velvet Ledger tokens (velvet-*, ledger-*, or #810021).',
  },
  {
    selector:
      'TemplateElement[value.raw=/\\b(?:bg|text|border|ring|from|to|via|fill|stroke|divide|outline|decoration|accent|caret|shadow)-(?:jazz|wine)-/]',
    message:
      '❌ [Velvet Ledger Guardrail] Legacy jazz-* and wine-* color tokens are prohibited. Use Velvet Ledger tokens (velvet-*, ledger-*, or #810021).',
  },
  {
    selector: "Property[key.name='fontSize'][value.type='Literal'][value.value<16]",
    message:
      '❌ [Typography Guardrail] Inline fontSize must be >= 16 to prevent iOS Safari auto-zoom and preserve POS readability.',
  },
];

const sub16pxTailwindRules = [
  {
    selector: 'Literal[value=/\\btext-(?:xs|sm|pos-xs|pos-sm)\\b/]',
    message:
      '❌ [Typography Guardrail] Sub-16px Tailwind text classes (text-xs, text-sm, text-pos-xs, text-pos-sm) are prohibited in active UI views. Use text-base or larger.',
  },
  {
    selector: 'TemplateElement[value.raw=/\\btext-(?:xs|sm|pos-xs|pos-sm)\\b/]',
    message:
      '❌ [Typography Guardrail] Sub-16px Tailwind text classes (text-xs, text-sm, text-pos-xs, text-pos-sm) are prohibited in active UI views. Use text-base or larger.',
  },
];

const printOnlyTemplateIgnores = [
  'frontend/src/features/admin/presentation/views/attendance/AttendanceReportModal.tsx',
  'frontend/src/features/admin/presentation/views/readings/components/ReadingDocumentSheet.tsx',
  'frontend/src/features/admin/presentation/views/readings/components/ReadingThermalSheet.tsx',
  'frontend/src/features/admin/presentation/views/transactions-overview/FinancialOverviewChartsAndBreakdown.tsx',
  'frontend/src/features/admin/presentation/views/transactions-overview/FinancialOverviewModeAndKpi.tsx',
  'frontend/src/features/admin/presentation/views/trends/AdminTrendsReportView.tsx',
  'frontend/src/features/check-history/presentation/components/CheckReceiptInspector.tsx',
  'frontend/src/features/checkout/presentation/bill-settlement/components/BillThermalReceiptMockup.tsx',
  'frontend/src/features/admin/presentation/views/payroll/**/*Thermal*.tsx',
];

export default tseslint.config(
  // 1. Global ignore patterns (compiled artifacts, lockfiles, temporary files, agent scripts)
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/public/**',
      '**/.expo/**',
      '**/.turbo/**',
      '**/.temp/**',
      '**/.agents/**',
      '**/*.d.ts',
      'packages/*/src/**/*.js',
      '**/packages/shared/src/database.types.ts',
      '**/scripts/**',
      '**/docs/**',
      '**/supabase/**',
      'packages/tablet-apk/android/**',
    ],
  },

  // 2. Base JavaScript & TypeScript Configuration
  js.configs.recommended,
  ...tseslint.configs.recommended,

  // 3. Shared Global Rules across all TS/JS files
  {
    files: ['**/*.{ts,tsx,js,jsx,mjs,cjs}'],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
      'no-console': ['warn', { allow: ['warn', 'error', 'info'] }],
    },
  },

  // 4. Configuration Files (Node environment)
  {
    files: ['**/*.config.{js,cjs,mjs}', '**/babel.config.js', '**/metro.config.js'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
      'no-undef': 'off',
    },
  },

  // 5. React Native & Tablet POS Front-End Rules
  {
    files: ['frontend/**/*.{ts,tsx}'],
    plugins: {
      react: fixupPluginRules(reactPlugin),
      'react-native': fixupPluginRules(reactNativePlugin),
      tailwindcss: tailwindPlugin,
    },
    languageOptions: {
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    settings: {
      react: {
        version: 'detect',
      },
      tailwindcss: {
        config: './frontend/tailwind.config.js',
        callees: ['className'],
      },
    },
    rules: {
      'react/jsx-uses-react': 'off',
      'react/react-in-jsx-scope': 'off',
      'react-native/no-inline-styles': 'warn',

      // React Native requires require() for static image assets
      '@typescript-eslint/no-require-imports': 'off',

      // Guardrail 1: Ban Web DOM Primitives, StyleSheet.create, legacy jazz/wine tokens, and inline fontSize < 16
      'no-restricted-syntax': ['error', ...frontendRestrictedSyntax],

      // Guardrail 2: Ban Expo Router & Navigation Frameworks (Role-based App.tsx invariant)
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'expo-router',
              message:
                '❌ [Routing Guardrail] Role-based switching in frontend/App.tsx is the sole navigation invariant. Expo Router is strictly prohibited.',
            },
            {
              name: '@react-navigation/native',
              message:
                '❌ [Routing Guardrail] Use role-based state switching in App.tsx instead of react-navigation.',
            },
          ],
        },
      ],
    },
  },

  // 5b. Guardrail 2b: Ban sub-16px Tailwind utilities in active UI views (outside print-only A4/thermal templates)
  {
    files: ['frontend/**/*.{ts,tsx}'],
    ignores: printOnlyTemplateIgnores,
    rules: {
      'no-restricted-syntax': ['error', ...frontendRestrictedSyntax, ...sub16pxTailwindRules],
    },
  },

  // 6. Guardrail 3: Strict Mock Isolation in Production Services
  {
    files: ['frontend/src/services/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['*mock*', '**/mock/**', '**/mockData*'],
              message:
                '❌ [Data Boundary Guardrail] Production API services must not import mock data. Types must come from @monks/shared, and real data from Supabase BaaS.',
            },
          ],
        },
      ],
    },
  }
);
