#!/usr/bin/env node
// Set the password of the website admin page (/admin) on the server.
// Run it in VS Code: Terminal > Run Task… > "Website: set the admin password"
// (or `npm run admin:password`). The password is typed here (hidden), turned
// into a one-way hash on this computer, and only the hash is sent to the
// server over the encrypted SSH connection. Signs everyone out.
// Later, the password can also be changed on the admin page itself.
//
// Forgotten password, without this computer: in the Tencent Cloud console,
// open the server, press 登录 (a terminal opens in the browser) and run
//   sudo node /srv/gsauto/app/scripts/admin-password.mjs --on-server
import { execFileSync } from "node:child_process";
import { randomBytes, scrypt } from "node:crypto";
import { renameSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";

const SERVER = process.env.GSAUTO_SERVER ?? "ubuntu@43.161.206.169";
const KEY = process.env.GSAUTO_KEY ?? path.join(os.homedir(), ".ssh", "gsauto_server");
const FILE = "/srv/gsauto/data/admin-password";

function ask(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    // Hide what is typed.
    rl._writeToOutput = (text) => rl.output.write(text.startsWith(question) ? text : "");
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

function hash(password) {
  const salt = randomBytes(16);
  return new Promise((resolve, reject) =>
    scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (error, key) =>
      error ? reject(error) : resolve(`scrypt$${salt.toString("base64url")}$${key.toString("base64url")}`),
    ),
  );
}

const first = await ask("New admin password (8+ characters) / 新密码（至少 8 位）: ");
if (first.length < 8) {
  console.error("Too short (8 characters minimum). / 太短（至少 8 位）。");
  process.exit(1);
}
const again = await ask("Type it again / 再次输入: ");
if (again !== first) {
  console.error("The two passwords do not match. / 两次输入不一致。");
  process.exit(1);
}
const line = await hash(first);
if (process.argv.includes("--on-server")) {
  // Readable by the website (group gsauto), like the file sent over SSH.
  writeFileSync(`${FILE}.tmp`, `${line}\n`, { mode: 0o660 });
  execFileSync("chown", ["ubuntu:gsauto", `${FILE}.tmp`]);
  renameSync(`${FILE}.tmp`, FILE);
} else {
  execFileSync("ssh", ["-i", KEY, "-o", "IdentitiesOnly=yes", SERVER, `umask 007 && cat > ${FILE}.tmp && mv ${FILE}.tmp ${FILE} && echo saved`], { input: `${line}\n`, stdio: ["pipe", "inherit", "inherit"] });
}
console.log("Admin password set. / 管理密码已设置。 Open the website's /admin page to sign in.");
