import js from '@eslint/js'
import globals from 'globals'
import pluginVue from 'eslint-plugin-vue'
import skipFormatting from '@vue/eslint-config-prettier/skip-formatting'

export default [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'docpouch-dev/db/**',
      'docpouch-dev/log/**',
      'coverage/**',
      'frontend/**',
      'backend/**',
      '__pycache__/**'
    ]
  },
  js.configs.recommended,
  ...pluginVue.configs['flat/essential'],
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node }
    }
  },
  skipFormatting,
  {
    rules: { 'vue/multi-word-component-names': 'off' }
  }
]
