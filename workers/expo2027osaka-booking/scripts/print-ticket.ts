import { issueTicketCode, maxTicketSerial } from "../src/domain/ticket-code.ts";

const bookingPageUrl = "https://uminoseisaku.com/expo2027osaka/book/";

const main = async (): Promise<void> => {
  const signingKey = process.env.TICKET_SIGNING_KEY ?? "";
  if (signingKey.length === 0) {
    throw new Error("TICKET_SIGNING_KEY is not set");
  }
  const serialText = process.argv[2] ?? "";
  if (!/^\d+$/.test(serialText)) {
    throw new Error("serial must be a non-negative integer");
  }
  const serial = Number(serialText);
  if (serial > maxTicketSerial) {
    throw new Error(`serial must be at most ${maxTicketSerial}`);
  }
  const issuedAtEpochSeconds = Math.floor(Date.now() / 1000);
  const ticketCode = await issueTicketCode({ issuedAtEpochSeconds, serial, signingKey });
  process.stdout.write(`${bookingPageUrl}?ticket=${ticketCode}\n`);
};

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
