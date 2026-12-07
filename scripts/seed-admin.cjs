/* eslint-disable @typescript-eslint/no-require-imports -- The standalone seed loads the existing TypeScript models through a CommonJS hook. */
const { randomUUID } = require("node:crypto");
const { readFileSync } = require("node:fs");
const typescript = require("typescript");
const { loadEnvConfig } = require("@next/env");
const bcrypt = require("bcryptjs");

const credentials = { email: process.env.INITIAL_ADMIN_EMAIL, password: process.env.INITIAL_ADMIN_PASSWORD };
delete process.env.INITIAL_ADMIN_EMAIL;
delete process.env.INITIAL_ADMIN_PASSWORD;
loadEnvConfig(process.cwd());
delete process.env.INITIAL_ADMIN_EMAIL;
delete process.env.INITIAL_ADMIN_PASSWORD;

require.extensions[".ts"] = (module, filename) => {
  const source = readFileSync(filename, "utf8");
  const result = typescript.transpileModule(source, { compilerOptions: { module: typescript.ModuleKind.CommonJS, target: typescript.ScriptTarget.ES2020, esModuleInterop: true } });
  module._compile(result.outputText, filename);
};

const mongoose = require("mongoose");
const { connectMongoDB } = require("../src/lib/db/mongodb.ts");
const { Admin } = require("../src/models/Admin.ts");
const { initialAdminSchema } = require("../src/validators/auth.schema.ts");

async function main() {
  const parsed = initialAdminSchema.safeParse(credentials);
  credentials.password = undefined;
  if (!parsed.success) throw new Error("Provide INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD in the current shell; the password must be 12–72 UTF-8 bytes.");

  await connectMongoDB();
  await Admin.init();
  if (await Admin.exists({})) throw new Error("An administrator already exists; no account was created.");
  const locks = mongoose.connection.db.collection("admin_bootstrap");
  const lock = { _id: "initial-admin", token: randomUUID(), createdAt: new Date() };
  try {
    await locks.insertOne(lock);
  } catch (error) {
    if (error?.code === 11000) throw new Error("Initial admin setup is already completed or in progress.");
    throw error;
  }

  try {
    if (await Admin.exists({})) throw new Error("An administrator already exists; no account was created.");
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    parsed.data.password = "";
    await Admin.create({ email: parsed.data.email, passwordHash, role: "admin", isActive: true });
    console.log("Initial administrator created. Remove temporary credentials from your shell.");
  } catch (error) {
    try {
      if (!await Admin.exists({})) await locks.deleteOne({ _id: lock._id, token: lock.token });
    } catch {
      console.error("Could not verify setup state; the bootstrap lock was retained.");
    }
    throw error;
  }
}

main().catch((error) => {
  console.error(`Admin setup failed: ${error.message}`);
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
