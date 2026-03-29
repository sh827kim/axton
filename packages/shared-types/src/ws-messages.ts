import type { Task } from "./task";

// 서버 → 클라이언트 WebSocket 메시지
export type WsServerMessage =
    | { type: "task_created"; payload: Task }
    | { type: "task_updated"; payload: Task }
    | { type: "task_deleted"; payload: { id: string } }
    | { type: "task_reordered"; payload: { tasks: Task[] } };

// 클라이언트 → 서버 WebSocket 메시지
export type WsClientMessage =
    | { type: "subscribe"; workspaceId: string }
    | { type: "unsubscribe"; workspaceId: string };
