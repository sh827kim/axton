import { Command } from "commander";
import type { TaskStatus } from "@axton/shared-types";
import { ApiClient } from "../lib/api-client";
import { readConfig } from "../lib/config";

const TASK_STATUSES: TaskStatus[] = [
  "backlog",
  "todo",
  "in_progress",
  "review",
  "done",
];

export function createTaskCommand(): Command {
  const task = new Command("task");
  const client = new ApiClient();

  task
    .command("list")
    .description("작업 목록 조회")
    .option("--workspace <name>", "워크스페이스 이름")
    .action(async (options: { workspace?: string }) => {
      const workspaceId = await resolveWorkspaceId(client, options.workspace);
      const items = await client.listTasks(workspaceId);

      if (items.length === 0) {
        console.log("등록된 작업이 없습니다.");
        return;
      }

      console.table(
        items.map((item) => ({
          id: item.id,
          title: item.title,
          status: item.status,
          priority: item.priority,
          progress: `${item.progress}%`,
        })),
      );
    });

  task
    .command("create")
    .description("새 작업 생성")
    .requiredOption("--title <title>", "작업 제목")
    .requiredOption("--goal <goal>", "작업 목표")
    .option("--workspace <name>", "워크스페이스 이름")
    .option("--description <description>", "설명")
    .option("--status <status>", "상태", "todo")
    .option("--priority <priority>", "우선순위", "medium")
    .option("--assignee <assignee>", "담당자")
    .action(
      async (options: {
        assignee?: string;
        description?: string;
        goal: string;
        priority: "low" | "medium" | "high" | "urgent";
        status: TaskStatus;
        title: string;
        workspace?: string;
      }) => {
        const workspaceId = await resolveWorkspaceId(client, options.workspace);
        const created = await client.createTask(workspaceId, {
          title: options.title,
          goal: options.goal,
          description: options.description,
          status: options.status,
          priority: options.priority,
          assignee: options.assignee,
        });

        console.log(`작업 생성 완료: ${created.title} (${created.id})`);
      },
    );

  task
    .command("update")
    .description("작업 상태 업데이트")
    .argument("<taskId>", "작업 ID")
    .option("--status <status>", "상태")
    .option("--progress <progress>", "진행률")
    .option("--goal <goal>", "목표")
    .option("--assignee <assignee>", "담당자")
    .action(
      async (
        taskId: string,
        options: {
          assignee?: string;
          goal?: string;
          progress?: string;
          status?: TaskStatus;
        },
      ) => {
        if (options.status && !TASK_STATUSES.includes(options.status)) {
          throw new Error(`지원하지 않는 상태입니다: ${options.status}`);
        }

        const updated = await client.updateTask(taskId, {
          status: options.status,
          progress:
            options.progress === undefined
              ? undefined
              : Number.parseInt(options.progress, 10),
          goal: options.goal,
          assignee: options.assignee,
        });

        console.log(`작업 업데이트 완료: ${updated.title} -> ${updated.status}`);
      },
    );

  return task;
}

async function resolveWorkspaceId(
  client: ApiClient,
  workspaceName?: string,
): Promise<string> {
  const config = readConfig();
  const effectiveName = workspaceName ?? config.workspaceName;

  if (!effectiveName) {
    throw new Error(
      "워크스페이스가 지정되지 않았습니다. --workspace 옵션을 주거나 workspace switch를 먼저 실행하세요.",
    );
  }

  const workspaces = await client.listWorkspaces();
  const matched = workspaces.find((item) => item.name === effectiveName);

  if (!matched) {
    throw new Error(`워크스페이스를 찾을 수 없습니다: ${effectiveName}`);
  }

  return matched.id;
}
