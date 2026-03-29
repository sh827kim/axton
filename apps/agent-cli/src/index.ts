#!/usr/bin/env node
import { Command } from "commander";
import { createTaskCommand } from "./commands/task";
import { createWorkspaceCommand } from "./commands/workspace";
import { readConfig, writeConfig } from "./lib/config";

async function main(): Promise<void> {
  const program = new Command();

  program
    .name("axton-agent")
    .description("Axton Agent CLI")
    .showHelpAfterError();

  program
    .command("config")
    .description("CLI 설정 확인 및 변경")
    .command("set")
    .argument("<key>", "설정 키")
    .argument("<value>", "설정 값")
    .action((key: string, value: string) => {
      const config = readConfig();

      if (key === "api-url") {
        writeConfig({
          ...config,
          apiUrl: value,
        });
        console.log(`api-url 설정 완료: ${value}`);
        return;
      }

      if (key === "workspace") {
        writeConfig({
          ...config,
          workspaceName: value,
        });
        console.log(`workspace 설정 완료: ${value}`);
        return;
      }

      throw new Error(`지원하지 않는 설정 키입니다: ${key}`);
    });

  program.addCommand(createWorkspaceCommand());
  program.addCommand(createTaskCommand());

  await program.parseAsync(process.argv);
}

void main().catch((error) => {
  console.error(
    error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다.",
  );
  process.exit(1);
});
