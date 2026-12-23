import nx from '@nx/eslint-plugin';
import angular from 'angular-eslint';
import baseConfig from '../../eslint.config.mjs';

const eslintConfig = [
  ...nx.configs['flat/angular'],
  ...nx.configs['flat/angular-template'],
  ...baseConfig,
  {
    files: ['**/*.ts'],
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: 'vb',
          style: 'camelCase',
        },
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: 'vb',
          style: 'kebab-case',
        },
      ],
      // The package root re-exports every component wrapper from one file: importing anything from it puts every
      // Ionic component used anywhere into the first screen's bundle. See core/ionic/provide-ionic.ts.
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@ionic/angular',
              message:
                "Import Ionic components from their own entry point (e.g. '@ionic/angular/ion-button'); use provideIonic() from core/ionic.",
            },
          ],
        },
      ],
    },
  },
  // Template accessibility rules (labels, alt text, keyboard access, valid ARIA).
  ...angular.configs.templateAccessibility.map((config) => ({ ...config, files: ['**/*.html'] })),
];

export default eslintConfig;
