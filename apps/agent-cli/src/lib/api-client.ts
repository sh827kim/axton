import type { CreateTaskInput, CreateWorkspaceInput, Task, UpdateTaskInput, Workspace, WorkspaceWithSummary } from "@axton/shared-types";
import { readConfig } from "./config";

interface WorkspacesResponse {
  items: WorkspaceWithSummary[];
}

interface TasksResponse {
  items: Task[];
}

export class ApiClient {
  constructor(private readonly baseUrl: string = readConfig().apiUrl) {}

  async listWorkspaces(): Promise<WorkspaceWithSummary[]> {
    const response = await fetch(`${this.baseUrl}/api/workspaces`);
    return this.unwrap<WorkspacesResponse>(response).then((data) => data.items);
  }

  async createWorkspace(input: CreateWorkspaceInput): Promise<Workspace> {
    const response = await fetch(`${this.baseUrl}/api/workspaces`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    });

    return this.unwrap<Workspace>(response);
  }

  async listTasks(workspaceId: string): Promise<Task[]> {
    const response = await fetch(`${this.baseUrl}/api/workspaces/${workspaceId}/tasks`);
    return this.unwrap<TasksResponse>(response).then((data) => data.items);
  }

  async createTask(workspaceId: string, input: CreateTaskInput): Promise<Task> {
    const response = await fetch(`${this.baseUrl}/api/workspaces/${workspaceId}/tasks`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    });

    return this.unwrap<Task>(response);
  }

  async updateTask(taskId: string, input: UpdateTaskInput): Promise<Task> {
    const response = await fetch(`${this.baseUrl}/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    });

    return this.unwrap<Task>(response);
  }

  private async unwrap<T>(response: Response): Promise<T> {
    const payload: unknown = await response.json();
    if (!response.ok) {
      const message =
        typeof payload === "object" &&
        payload !== null &&
        "error" in payload &&
        typeof payload.error === "string"
          ? payload.error
          : "요청 처리에 실패했습니다.";

      throw new Error(message);
    }

    return payload as T;
  }
}
