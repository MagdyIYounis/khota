#!/usr/bin/env node
// Mock Antigravity CLI (`agy`) for tests. Unlike gemini-cli, agy print mode does
// NOT read content from stdin — the content is inside the -p prompt. The test
// selects behavior via --model <mode>.
//   success -> echoes the content that followed "TECHNICAL CONTENT:" in the prompt
//   quota / auth / empty / fail / timeout -> matching failure classes

const args = process.argv.slice(2);
const pi = args.indexOf("-p");
const prompt = pi >= 0 ? args[pi + 1] || "" : "";
const mi = args.indexOf("--model");
const mode = mi >= 0 ? args[mi + 1] : "success";

switch (mode) {
  case "quota":
    process.stderr.write("Error: resource exhausted (429)\n");
    process.exit(1);
  case "auth":
    process.stderr.write("Error: this client is no longer supported; please login\n");
    process.exit(1);
  case "empty":
    process.exit(0);
  case "fail":
    process.stderr.write("boom\n");
    process.exit(2);
  case "timeout":
    setTimeout(() => process.exit(0), 10000);
    break;
  default: {
    const marker = "TECHNICAL CONTENT:";
    const idx = prompt.indexOf(marker);
    const content = idx >= 0 ? prompt.slice(idx + marker.length).trim() : "";
    process.stdout.write("# Simplified\n\n" + content + "\n");
    process.exit(0);
  }
}
