#!/usr/bin/env node
// Mock Gemini CLI for tests. The real provider passes a minimal environment, so
// the test selects behavior through the model flag: -m <mode>.
//   success  -> echoes a simplified doc built from stdin (preserves content)
//   quota    -> stderr "resource exhausted 429", exit 1
//   auth     -> stderr "unauthenticated: please login", exit 1
//   empty    -> prints nothing, exit 0  (invalid-output)
//   timeout  -> sleeps well past any test timeout
//   fail     -> stderr "boom", exit 2

const args = process.argv.slice(2);
let mode = "success";
const mi = args.indexOf("-m");
if (mi >= 0 && args[mi + 1]) mode = args[mi + 1];

let input = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (c) => (input += c));
process.stdin.on("end", () => {
  switch (mode) {
    case "quota":
      process.stderr.write("Error: resource exhausted (429 too many requests)\n");
      process.exit(1);
    case "auth":
      process.stderr.write("Error: unauthenticated: please login to the Gemini CLI\n");
      process.exit(1);
    case "empty":
      process.exit(0);
    case "env":
      process.stdout.write("GEMINI_API_KEY=" + (process.env.GEMINI_API_KEY ? "present" : "absent") + "\n");
      process.exit(0);
    case "fail":
      process.stderr.write("boom\n");
      process.exit(2);
    case "timeout":
      setTimeout(() => process.exit(0), 10000);
      return;
    default:
      process.stdout.write("# Simplified\n\n" + input.trim() + "\n");
      process.exit(0);
  }
});
