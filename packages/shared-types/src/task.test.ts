import { describe, expect, it } from "vitest";
import { createTaskSchema, updateTaskSchema } from "./task";

describe("createTaskSchema", () => {
  it("적절한 기본값을 채운다", () => {
    const parsed = createTaskSchema.parse({
      title: "모노레포 마이그레이션",
    });

    expect(parsed.status).toBe("todo");
    expect(parsed.priority).toBe("medium");
  });

  it("빈 제목은 허용하지 않는다", () => {
    expect(() =>
      createTaskSchema.parse({
        title: "",
      }),
    ).toThrow();
  });
});

describe("updateTaskSchema", () => {
  it("nullable 필드를 null로 비울 수 있다", () => {
    const parsed = updateTaskSchema.parse({
      goal: null,
      assignee: null,
    });

    expect(parsed.goal).toBeNull();
    expect(parsed.assignee).toBeNull();
  });
});
