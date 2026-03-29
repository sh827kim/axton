import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export interface AgentCliConfig {
  apiUrl: string;
  workspaceName: string | null;
}

const DEFAULT_CONFIG: AgentCliConfig = {
  apiUrl: "http://localhost:3456",
  workspaceName: null,
};

export function getConfigPath(): string {
  return path.join(os.homedir(), ".axton", "config.json");
}

export function readConfig(): AgentCliConfig {
  const configPath = getConfigPath();
  if (!fs.existsSync(configPath)) {
    return DEFAULT_CONFIG;
  }

  const parsed = JSON.parse(fs.readFileSync(configPath, "utf8")) as Partial<AgentCliConfig>;
  return {
    apiUrl: parsed.apiUrl ?? DEFAULT_CONFIG.apiUrl,
    workspaceName: parsed.workspaceName ?? DEFAULT_CONFIG.workspaceName,
  };
}

export function writeConfig(nextConfig: AgentCliConfig): void {
  const configPath = getConfigPath();
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  fs.writeFileSync(configPath, JSON.stringify(nextConfig, null, 2));
}
