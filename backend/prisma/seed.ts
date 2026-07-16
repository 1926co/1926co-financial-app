import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Bank reference data (PRD 9.3) is global, shared seed data — not per-user
 * like Theme — so it's seeded here rather than at signup. This is the
 * default set today; a future admin layer edits the Bank table directly
 * instead of this list.
 */
const BANKS = [
  { name: "Barclays", color: "#00AEEF", senderDomains: ["@barclays.co.uk", "@barclaycard.co.uk"], nameMatchers: ["barclays", "barclaycard"] },
  { name: "Monzo", color: "#FF4F6D", senderDomains: ["@monzo.com"], nameMatchers: ["monzo"] },
  { name: "Wise", color: "#9FE1CB", senderDomains: ["@wise.com"], nameMatchers: ["wise"] },
  { name: "UBA", color: "#E24B4A", senderDomains: ["@uba.com", "@ubagroup.com"], nameMatchers: ["\\buba\\b"] },
  { name: "GTBank", color: "#F5A623", senderDomains: ["@gtbank.com"], nameMatchers: ["gtbank", "guaranty trust"] },
  { name: "Zenith Bank", color: "#0033A0", senderDomains: ["@zenithbank.com"], nameMatchers: ["zenith"] },
  { name: "Access Bank", color: "#E30613", senderDomains: ["@accessbankplc.com"], nameMatchers: ["access bank"] },
  { name: "First Bank", color: "#002D72", senderDomains: ["@firstbanknigeria.com"], nameMatchers: ["first bank"] },
];

async function main() {
  for (const [i, bank] of BANKS.entries()) {
    await prisma.bank.upsert({
      where: { name: bank.name },
      update: { color: bank.color, senderDomains: bank.senderDomains, nameMatchers: bank.nameMatchers, sortOrder: i },
      create: { ...bank, sortOrder: i },
    });
  }
  console.log(`Seeded ${BANKS.length} banks.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
