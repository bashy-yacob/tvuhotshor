// Terminal questions for the admin scripts. Hidden input for passwords when run in a terminal.
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

let piped: string[] | undefined;

/** When stdin is not a terminal (piped input), lines are read in order. */
async function pipedLine(): Promise<string> {
  if (!piped) {
    let data = "";
    for await (const chunk of stdin) data += chunk;
    piped = data.split(/\r?\n/);
  }
  return piped.shift() ?? "";
}

export async function ask(question: string): Promise<string> {
  if (!stdin.isTTY) {
    stdout.write(question + "\n");
    return (await pipedLine()).trim();
  }
  const rl = createInterface({ input: stdin, output: stdout });
  const answer = await rl.question(question);
  rl.close();
  return answer.trim();
}

export async function askHidden(question: string): Promise<string> {
  if (!stdin.isTTY) {
    stdout.write(question + "\n");
    return pipedLine();
  }
  stdout.write(question);
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding("utf8");
  let value = "";
  return new Promise((resolve, reject) => {
    const onData = (key: string) => {
      for (const ch of key) {
        if (ch === "\r" || ch === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          stdout.write("\n");
          resolve(value);
          return;
        }
        if (ch === "\u0003") {
          stdin.setRawMode(false);
          reject(new Error("Cancelled."));
          return;
        }
        if (ch === "\u007f" || ch === "\b") value = value.slice(0, -1);
        else value += ch;
      }
    };
    stdin.on("data", onData);
  });
}
