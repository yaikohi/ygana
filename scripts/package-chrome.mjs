import { zip } from "wxt";

await zip({
  browser: "chrome",
  zip: {
    name: "ygana",
    zipSources: false,
  },
});
