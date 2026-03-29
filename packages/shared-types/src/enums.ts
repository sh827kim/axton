// 작업 상태
export const TaskStatus = {
    BACKLOG: "backlog",
    TODO: "todo",
    IN_PROGRESS: "in_progress",
    REVIEW: "review",
    DONE: "done",
} as const;

export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];

// 칸반 컬럼 순서 (UI 렌더링에 사용)
export const TASK_STATUS_ORDER: TaskStatus[] = [
    TaskStatus.BACKLOG,
    TaskStatus.TODO,
    TaskStatus.IN_PROGRESS,
    TaskStatus.REVIEW,
    TaskStatus.DONE,
];

// 작업 우선순위
export const Priority = {
    LOW: "low",
    MEDIUM: "medium",
    HIGH: "high",
    URGENT: "urgent",
} as const;

export type Priority = (typeof Priority)[keyof typeof Priority];

// 작업 변경 이력 소스
export const UpdateSource = {
    CLI: "cli",
    WEB: "web",
    API: "api",
} as const;

export type UpdateSource = (typeof UpdateSource)[keyof typeof UpdateSource];
