#!/usr/bin/env node
import open from "open";
import { startServer } from "./server";

interface CliOptions {
  openBrowser: boolean;
  port: number;
}

async function main(argv: string[]): Promise<void> {
  const [command = "start", ...rest] = argv;

  if (command !== "start") {
    throw new Error(`지원하지 않는 명령입니다: ${command}`);
  }

  const options = parseStartOptions(rest);
  const started = startServer({
    port: options.port,
  });

  const url = `http://localhost:${started.port}`;
  console.log(`Axton server listening on ${url}`);
  console.log(`Database: ${started.dbPath}`);

  if (options.openBrowser) {
    await open(url);
  }

  const shutdown = async () => {
    await started.close();
    process.exit(0);
  };

  process.once("SIGINT", () => void shutdown());
  process.once("SIGTERM", () => void shutdown());
}

function parseStartOptions(argv: string[]): CliOptions {
  let port = 3456;
  let openBrowser = true;

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];

    if (token === "--no-open") {
      openBrowser = false;
      continue;
    }

    if (token === "--port") {
      const rawPort = argv[index + 1];
      if (!rawPort) {
        throw new Error("--port 값이 필요합니다.");
      }

      port = Number.parseInt(rawPort, 10);
      index += 1;
    }
  }

  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(`유효하지 않은 포트입니다: ${port}`);
  }

  return {
    openBrowser,
    port,
  };
}

void main(process.argv.slice(2)).catch((error) => {
  console.error(
    error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다.",
  );
  process.exit(1);
});
