import { EmailProviderType } from "@prisma/client";
import { EmailProvider } from "./types";
import { mockProvider } from "./mockProvider";
import { gmailProvider } from "./gmailProvider";
import { outlookProvider } from "./outlookProvider";
import { imapProvider } from "./imapProvider";

const registry: Record<EmailProviderType, EmailProvider> = {
  mock: mockProvider,
  gmail: gmailProvider,
  outlook: outlookProvider,
  yahoo: imapProvider,
  imap: imapProvider,
};

export function getEmailProvider(type: EmailProviderType): EmailProvider {
  return registry[type];
}

export * from "./types";
