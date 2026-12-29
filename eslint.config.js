import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'graft'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  { files: ['src/client/**/*.{ts,tsx}'], ...reactHooks.configs.flat.recommended },
);
