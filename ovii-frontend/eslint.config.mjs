import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Pre-existing debt: surfaced as warnings so new code is flagged
      // without blocking CI. Tighten back to "error" as these are typed.
      "@typescript-eslint/no-explicit-any": "warn",
      // React Compiler advisory: fetching data in an effect and setting
      // state from the result is an intentional pattern in these pages.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  {
    ignores: [".next/**", "out/**", "build/**", "node_modules/**", "next-env.d.ts"],
  },
];

export default eslintConfig;
