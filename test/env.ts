// Test environment: a separate local database, "<name>_test", never the development one.
import "dotenv/config";

const LOCAL = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

export function testDatabaseUrl(): string | null {
  const base = process.env.DATABASE_URL;
  if (!base) return null;
  const url = new URL(base);
  if (!LOCAL.has(url.hostname)) throw new Error("Tests run only against a local database.");
  const name = url.pathname.replace(/^\//, "");
  url.pathname = `/${name.endsWith("_test") ? name : `${name}_test`}`;
  return url.toString();
}
