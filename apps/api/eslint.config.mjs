import baseConfig from '../../eslint.config.mjs';

const eslintConfig = [
  ...baseConfig,
  {
    ignores: ['src/generated/**'],
  },
  {
    files: ['**/src/**/*.ts', '**/test/**/*.ts'],
    rules: {
      // NestJS declares its option types (NestApplicationOptions, ValidationPipeOptions…) as classes,
      // so every plain options object would be flagged.
      '@typescript-eslint/no-unsafe-class-instance-assignment': 'off',
    },
  },
];

export default eslintConfig;
