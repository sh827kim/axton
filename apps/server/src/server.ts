import { closeDatabase, createDatabase, type ResolveDatabasePathOptions } from "@axton/db";
import { serve } from "@hono/node-server";
import { createApp } from "./app";

export interface StartServerOptions extends ResolveDatabasePathOptions {
  port?: number;
}

export interface StartedServer {
  dbPath: string;
  port: number;
  close: () => Promise<void>;
  server: ReturnType<typeof serve>;
}

export function startServer(options: StartServerOptions = {}): StartedServer {
  const port = options.port ?? 3456;
  const dbContext = createDatabase(options);
  const app = createApp(dbContext);

  const server = serve({
    fetch: app.fetch,
    hostname: "127.0.0.1",
    port,
  });

  return {
    port,
    server,
    dbPath: dbContext.dbPath,
    close: async () => {
      await new Promise<void>((resolve) => {
        server.close(() => {
          resolve();
        });
      });

      closeDatabase(dbContext);
    },
  };
}
