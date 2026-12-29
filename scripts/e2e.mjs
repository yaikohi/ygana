import { runSmokeTest } from "./e2e/run.mjs";

runSmokeTest().then(
  () => {
    console.log("Firefox e2e smoke test passed");
  },
  (error) => {
    console.error(`Firefox e2e smoke test failed: ${error.message}`);
    if (error.stack) console.error(error.stack);
    process.exitCode = 1;
  },
);
