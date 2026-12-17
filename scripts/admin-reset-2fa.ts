// npm run admin:reset-2fa (spec 6.1): when the secretary lost access to her email and her backup codes.
// Clears the backup codes and the pending code, forgets every remembered computer, and signs out.
// The password stays; at the next login she gets a code by email and 10 new backup codes.
import { createSeedClient } from "../prisma/seed-client";
import { ask } from "./prompt";

async function main() {
  const prisma = createSeedClient();
  try {
    const email = (await ask("Email of the admin user: ")).toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new Error("No user with this email.");
    if ((await ask(`Reset two-step verification for ${email}? Type yes: `)) !== "yes") throw new Error("Cancelled.");

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { recoveryCodes: [], emailCodeHash: null, emailCodeExpiresAt: null, emailCodeAttempts: 0 },
      }),
      prisma.trustedDevice.deleteMany({ where: { userId: user.id } }),
      prisma.session.deleteMany({ where: { userId: user.id } }),
      prisma.auditLog.create({ data: { userId: user.id, action: "2fa_reset", entity: "User", entityId: user.id } }),
    ]);
    console.log("Two-step verification reset. Remembered computers and sessions were removed.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
