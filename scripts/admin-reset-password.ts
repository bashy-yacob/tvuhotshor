// npm run admin:reset-password (spec 6.1): run by the developer, there is no "forgot password" in the UI.
// Sets a new password, clears the lock, and signs out every session.
import { hashPassword, MIN_PASSWORD_LENGTH } from "../src/lib/auth/password";
import { createSeedClient } from "../prisma/seed-client";
import { ask, askHidden } from "./prompt";

async function main() {
  const prisma = createSeedClient();
  try {
    const email = (await ask("Email of the admin user: ")).toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new Error("No user with this email.");
    const password = await askHidden(`New password (at least ${MIN_PASSWORD_LENGTH} characters): `);
    if (password.length < MIN_PASSWORD_LENGTH) throw new Error(`The password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    if ((await askHidden("Repeat the new password: ")) !== password) throw new Error("The passwords do not match.");

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: await hashPassword(password), failedAttempts: 0, lockedUntil: null },
      }),
      prisma.session.deleteMany({ where: { userId: user.id } }),
      prisma.auditLog.create({ data: { userId: user.id, action: "password_reset", entity: "User", entityId: user.id } }),
    ]);
    console.log("Password changed. All sessions were signed out.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
