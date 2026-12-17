// Sending email. Until task 0.7 connects Resend there is only the development driver:
// on a local site (SITE_URL on localhost) the message is printed to the terminal (spec 6.1).
// Anywhere else sending fails loudly, so production never silently skips an email.
import "server-only";

export type Email = { to: string; subject: string; text: string };

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function isLocalSite(): boolean {
  try {
    return LOCAL_HOSTS.has(new URL(process.env.SITE_URL ?? "").hostname);
  } catch {
    return false;
  }
}

export async function sendEmail(email: Email): Promise<void> {
  if (isLocalSite()) {
    console.info(
      ["", "----- email (development, not sent) -----", `To: ${email.to}`, `Subject: ${email.subject}`, "", email.text, "-----------------------------------------", ""].join("\n"),
    );
    return;
  }
  throw new Error("Email sending is not configured yet (task 0.7).");
}
