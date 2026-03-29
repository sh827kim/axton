import { Command } from "commander";
import { ApiClient } from "../lib/api-client";
import { readConfig, writeConfig } from "../lib/config";

export function createWorkspaceCommand(): Command {
  const workspace = new Command("workspace");
  const client = new ApiClient();

  workspace
    .command("list")
    .description("워크스페이스 목록 조회")
    .action(async () => {
      const items = await client.listWorkspaces();
      if (items.length === 0) {
        console.log("등록된 워크스페이스가 없습니다.");
        return;
      }

      console.table(
        items.map((item) => ({
          id: item.id,
          name: item.name,
          tasks: item.taskCount,
          completed: item.completedCount,
          progress: `${item.overallProgress}%`,
        })),
      );
    });

  workspace
    .command("create")
    .description("새 워크스페이스 생성")
    .requiredOption("--name <name>", "워크스페이스 이름")
    .option("--description <description>", "설명")
    .action(async (options: { description?: string; name: string }) => {
      const created = await client.createWorkspace({
        name: options.name,
        description: options.description,
      });

      console.log(`워크스페이스 생성 완료: ${created.name} (${created.id})`);
    });

  workspace
    .command("switch")
    .description("기본 워크스페이스 전환")
    .requiredOption("--name <name>", "워크스페이스 이름")
    .action(async (options: { name: string }) => {
      const workspaces = await client.listWorkspaces();
      const matched = workspaces.find((item) => item.name === options.name);

      if (!matched) {
        throw new Error(`워크스페이스를 찾을 수 없습니다: ${options.name}`);
      }

      const config = readConfig();
      writeConfig({
        ...config,
        workspaceName: matched.name,
      });

      console.log(`기본 워크스페이스를 ${matched.name}(으)로 설정했습니다.`);
    });

  return workspace;
}
