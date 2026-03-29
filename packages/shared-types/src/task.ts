import { z } from "zod";
import { type Priority, type TaskStatus, type UpdateSource } from "./enums";

// --- 요청 스키마 ---

export const createTaskSchema = z.object({
    title: z.string().min(1).max(200),
    description: z.string().max(5000).optional(),
    status: z
        .enum(["backlog", "todo", "in_progress", "review", "done"])
        .default("todo"),
    priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
    goal: z.string().max(2000).optional(),
    assignee: z.string().max(100).optional(),
});

export const updateTaskSchema = z.object({
    title: z.string().min(1).max(200).optional(),
    description: z.string().max(5000).nullable().optional(),
    status: z.enum(["backlog", "todo", "in_progress", "review", "done"]).optional(),
    priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
    goal: z.string().max(2000).nullable().optional(),
    progress: z.number().int().min(0).max(100).optional(),
    assignee: z.string().max(100).nullable().optional(),
});

export const reorderTasksSchema = z.object({
    // 순서 변경할 작업 ID 배열 (새 순서대로)
    taskIds: z.array(z.string()).min(1),
    // 이동 대상 컬럼 (컬럼 간 이동 시 사용)
    status: z
        .enum(["backlog", "todo", "in_progress", "review", "done"])
        .optional(),
});

// --- 응답 타입 ---

export interface Task {
    id: string;
    workspaceId: string;
    title: string;
    description: string | null;
    status: TaskStatus;
    priority: Priority;
    goal: string | null;
    progress: number;
    assignee: string | null;
    sortOrder: number;
    createdAt: string;
    updatedAt: string;
}

export interface TaskUpdate {
    id: string;
    taskId: string;
    field: string;
    oldValue: string | null;
    newValue: string | null;
    source: UpdateSource;
    createdAt: string;
}

// 칸반 보드 응답 (상태별 그룹)
export interface BoardResponse {
    workspace: { id: string; name: string };
    columns: Record<TaskStatus, Task[]>;
    summary: {
        total: number;
        completed: number;
        overallProgress: number;
    };
}

// --- 요청 타입 추출 ---

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ReorderTasksInput = z.infer<typeof reorderTasksSchema>;
