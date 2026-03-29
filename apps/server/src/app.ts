import fs from "node:fs";
import path from "node:path";
import {
  createTask,
  createWorkspace,
  findWorkspaceByName,
  listTaskUpdates,
  listTasksByWorkspace,
  listWorkspaces,
  type DatabaseContext,
  updateTask,
} from "@axton/db";
import {
  createTaskSchema,
  createWorkspaceSchema,
  updateTaskSchema,
} from "@axton/shared-types";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";

interface AppBindings {
  Variables: {
    db: DatabaseContext;
  };
}

export function createApp(context: DatabaseContext): Hono<AppBindings> {
  const app = new Hono<AppBindings>();

  app.use("*", async (c, next) => {
    c.set("db", context);
    await next();
  });

  app.get("/health", (c) =>
    c.json({
      status: "ok",
      timestamp: new Date().toISOString(),
    }),
  );

  app.get("/api/meta", (c) =>
    c.json({
      appName: "axton",
      dbPath: c.get("db").dbPath,
      workspaceCount: listWorkspaces(c.get("db")).length,
    }),
  );

  app.get("/api/workspaces", (c) =>
    c.json({
      items: listWorkspaces(c.get("db")),
    }),
  );

  app.post("/api/workspaces", async (c) => {
    const payload = await c.req.json();
    const parsed = createWorkspaceSchema.safeParse(payload);

    if (!parsed.success) {
      return c.json(
        {
          error: "유효하지 않은 워크스페이스 생성 요청입니다.",
          issues: parsed.error.flatten(),
        },
        400,
      );
    }

    const existing = findWorkspaceByName(c.get("db"), parsed.data.name);
    if (existing) {
      return c.json(
        {
          error: "동일한 이름의 워크스페이스가 이미 존재합니다.",
        },
        409,
      );
    }

    return c.json(createWorkspace(c.get("db"), parsed.data), 201);
  });

  app.get("/api/workspaces/:workspaceId/tasks", (c) => {
    const workspaceId = c.req.param("workspaceId");
    return c.json({
      items: listTasksByWorkspace(c.get("db"), workspaceId),
    });
  });

  app.post("/api/workspaces/:workspaceId/tasks", async (c) => {
    const workspaceId = c.req.param("workspaceId");
    const payload = await c.req.json();
    const parsed = createTaskSchema.safeParse(payload);

    if (!parsed.success) {
      return c.json(
        {
          error: "유효하지 않은 작업 생성 요청입니다.",
          issues: parsed.error.flatten(),
        },
        400,
      );
    }

    try {
      const task = createTask(c.get("db"), workspaceId, parsed.data);
      return c.json(task, 201);
    } catch (error) {
      return c.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "작업 생성 중 오류가 발생했습니다.",
        },
        404,
      );
    }
  });

  app.patch("/api/tasks/:taskId", async (c) => {
    const taskId = c.req.param("taskId");
    const payload = await c.req.json();
    const parsed = updateTaskSchema.safeParse(payload);

    if (!parsed.success) {
      return c.json(
        {
          error: "유효하지 않은 작업 수정 요청입니다.",
          issues: parsed.error.flatten(),
        },
        400,
      );
    }

    const updated = updateTask(c.get("db"), taskId, parsed.data);
    if (!updated) {
      return c.json(
        {
          error: "작업을 찾을 수 없습니다.",
        },
        404,
      );
    }

    return c.json(updated);
  });

  app.get("/api/tasks/:taskId/updates", (c) =>
    c.json({
      items: listTaskUpdates(c.get("db"), c.req.param("taskId")),
    }),
  );

  mountStaticApp(app);

  app.notFound((c) =>
    c.json(
      {
        error: "요청한 리소스를 찾을 수 없습니다.",
      },
      404,
    ),
  );

  return app;
}

function mountStaticApp(app: Hono<AppBindings>): void {
  const webOutDir = path.resolve(process.cwd(), "apps/web/out");
  if (!fs.existsSync(webOutDir)) {
    return;
  }

  app.use("/_next/*", serveStatic({ root: webOutDir }));
  app.use(
    "/*",
    serveStatic({
      root: webOutDir,
      rewriteRequestPath: (requestPath) =>
        requestPath === "/" ? "/index.html" : requestPath,
    }),
  );
}
