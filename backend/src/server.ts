import { createApp } from "./app";
import { env } from "./config/env";
import { loadBankRegistry } from "./services/bankRegistry";

async function main() {
  // Bank sender/matcher data is DB-backed (see Bank model) but read
  // synchronously from an in-memory cache during requests — load it once
  // before accepting traffic.
  await loadBankRegistry();

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`Finance Tracker API listening on http://localhost:${env.port}`);
  });
}

main();
