import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";

/** Base config for every TS package. */
export const base = tseslint.config(
  { ignores: ["dist/**", "node_modules/**", ".turbo/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
    },
  },
);

/** React apps (web, later mobile). */
export const react = tseslint.config(...base, {
  files: ["**/*.{ts,tsx}"],
  languageOptions: { globals: globals.browser },
  plugins: { "react-hooks": reactHooks },
  rules: {
    "react-hooks/rules-of-hooks": "error",
    "react-hooks/exhaustive-deps": "warn",
  },
});

/** Node services. */
export const node = tseslint.config(...base, {
  languageOptions: { globals: globals.node },
});

export default base;
