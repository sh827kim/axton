import { z } from "zod";

// --- 요청 스키마 ---

export const createWorkspaceSchema = z.object({
    name: z.string().min(1).max(100),
    description: z.string().max(500).optional(),
});

export const updateWorkspaceSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(500).nullable().optional(),
});

// --- 응답 타입 ---

export interface Workspace {
    id: string;
    name: string;
    description: string | null;
    createdAt: string;
    updatedAt: string;
}

// 대시보드용 요약 정보 포함
export interface WorkspaceWithSummary extends Workspace {
    taskCount: number;
    completedCount: number;
    overallProgress: number;
}

// --- 요청 타입 추출 ---

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;
