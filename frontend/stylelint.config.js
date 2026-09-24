export default {
  overrides: [
    {
      files: ["**/*.vue"],
      customSyntax: "postcss-html",
    },
    {
      files: [
        "src/styles/domains/dashboard-home-theme.css",
        "src/styles/tokens/dashboard-theme.css",
        "src/components/dashboard/DashboardSearchControl.vue",
      ],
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
