import { describe, expect, it } from "vitest";
import { buildWorkspaceSummary, resolveDatabasePath } from "./index";

describe("resolveDatabasePath", () => {
  it("명시된 경로를 우선 사용한다", () => {
    const resolved = resolveDatabasePath({
      dbPath: "/tmp/axton-test.db",
      homeDir: "/Users/example",
    });

    expect(resolved).toBe("/tmp/axton-test.db");
  });

  it("기본 경로를 홈 디렉토리 아래에 만든다", () => {
    const resolved = resolveDatabasePath({
      homeDir: "/Users/example",
    });

    expect(resolved).toBe("/Users/example/.axton/data.db");
  });
});

describe("buildWorkspaceSummary", () => {
  it("작업 수, 완료 수, 평균 진행률을 계산한다", () => {
    const summary = buildWorkspaceSummary([
      { status: "todo", progress: 10 },
      { status: "done", progress: 100 },
      { status: "in_progress", progress: 50 },
    ]);

    expect(summary).toEqual({
      taskCount: 3,
      completedCount: 1,
      overallProgress: 53,
    });
  });

  it("작업이 없으면 0으로 채운다", () => {
    expect(buildWorkspaceSummary([])).toEqual({
      taskCount: 0,
      completedCount: 0,
      overallProgress: 0,
    });
  });
});
