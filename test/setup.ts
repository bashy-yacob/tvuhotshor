// Runs in every test file before imports: point the app at the test database.
import { testDatabaseUrl } from "./env";

const url = testDatabaseUrl();
if (url) process.env.DATABASE_URL = url;
process.env.AUTH_SECRET ??= "test-secret-test-secret-test-secret-0123456789";
