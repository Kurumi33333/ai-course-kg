export default {
  overrides: [
    {
      files: ["**/*.vue"],
      customSyntax: "postcss-html",
    },
    {
      files: ["src/styles/tokens/dashboard-theme.css"],
      rules: {
        "declaration-no-important": true,
        "no-duplicate-selectors": true,
      },
    },
  ],
  rules: {
    "custom-property-pattern": "^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$",
    "declaration-block-no-duplicate-custom-properties": true,
  },
};
