"use client";

import { useEffect, useState, useTransition } from "react";
import type { Task, WorkspaceWithSummary } from "@axton/shared-types";

interface WorkspacesResponse {
  items: WorkspaceWithSummary[];
}

interface TasksResponse {
  items: Task[];
}

export function WorkspaceDashboard() {
  const [workspaces, setWorkspaces] = useState<WorkspaceWithSummary[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        const response = await fetch("/api/workspaces", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("워크스페이스 목록을 불러오지 못했습니다.");
        }

        const data = (await response.json()) as WorkspacesResponse;
        if (cancelled) {
          return;
        }

        setError(null);
        setWorkspaces(data.items);
        if (!selectedWorkspaceId && data.items.length > 0) {
          startTransition(() => {
            setSelectedWorkspaceId(data.items[0]?.id ?? null);
          });
        }
      } catch (fetchError) {
        if (!cancelled) {
          setError(
            fetchError instanceof Error
              ? fetchError.message
              : "알 수 없는 오류가 발생했습니다.",
          );
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [selectedWorkspaceId, startTransition]);

  useEffect(() => {
    if (!selectedWorkspaceId) {
      setTasks([]);
      return;
    }

    let cancelled = false;

    const run = async () => {
      try {
        const response = await fetch(`/api/workspaces/${selectedWorkspaceId}/tasks`, {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("작업 목록을 불러오지 못했습니다.");
        }

        const data = (await response.json()) as TasksResponse;
        if (!cancelled) {
          setError(null);
          setTasks(data.items);
        }
      } catch (fetchError) {
        if (!cancelled) {
          setError(
            fetchError instanceof Error
              ? fetchError.message
              : "알 수 없는 오류가 발생했습니다.",
          );
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [selectedWorkspaceId]);

  return (
    <section className="dashboard">
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">워크스페이스</h2>
            <p className="panel-copy">
              서버 API에서 읽어온 워크스페이스입니다. CLI로 새 워크스페이스를 만들면
              여기에서 바로 확인할 수 있습니다.
            </p>
          </div>
          <div className="metric">{isPending ? "전환 중" : `${workspaces.length}개`}</div>
        </div>

        {error ? <div className="error">{error}</div> : null}

        {workspaces.length === 0 ? (
          <div className="empty">
            아직 워크스페이스가 없습니다. `axton-agent workspace create --name "..."`
            로 첫 워크스페이스를 생성하세요.
          </div>
        ) : (
          <div className="workspace-grid">
            {workspaces.map((workspace) => (
              <article
                key={workspace.id}
                className={`workspace-card ${
                  workspace.id === selectedWorkspaceId ? "is-active" : ""
                }`}
              >
                <button
                  className="workspace-button"
                  type="button"
                  onClick={() =>
                    startTransition(() => {
                      setSelectedWorkspaceId(workspace.id);
                    })
                  }
                >
                  <h3>{workspace.name}</h3>
                  <p className="panel-copy">
                    {workspace.description ?? "설명이 아직 없습니다."}
                  </p>
                  <div className="metric-row">
                    <span className="metric">작업 {workspace.taskCount}</span>
                    <span className="metric">완료 {workspace.completedCount}</span>
                    <span className="metric">진행률 {workspace.overallProgress}%</span>
                  </div>
                </button>
              </article>
            ))}
          </div>
        )}
      </div>

      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">작업</h2>
            <p className="panel-copy">
              선택한 워크스페이스의 작업 상태입니다. 이후 칸반 UI와 WebSocket은 이
              기반 위에 확장하면 됩니다.
            </p>
          </div>
        </div>

        {!selectedWorkspaceId ? (
          <div className="empty">먼저 워크스페이스를 선택하세요.</div>
        ) : tasks.length === 0 ? (
          <div className="empty">아직 등록된 작업이 없습니다.</div>
        ) : (
          <div className="task-list">
            {tasks.map((task) => (
              <article key={task.id} className="task-item">
                <h3>{task.title}</h3>
                <p className="panel-copy">{task.goal ?? "정의된 목표가 없습니다."}</p>
                <div className="task-meta">
                  <span className="pill">상태 {task.status}</span>
                  <span className="pill">우선순위 {task.priority}</span>
                  <span className="pill">진행률 {task.progress}%</span>
                  {task.assignee ? <span className="pill">담당 {task.assignee}</span> : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
