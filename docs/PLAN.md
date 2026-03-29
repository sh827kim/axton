# Axton - 구현 계획서

## 1. 개요

Axton은 AI Agent(Claude Code 등)가 수행하는 작업을 효과적으로 관리하기 위한 도구입니다.

- **Agent**는 `axton-agent` CLI로 작업 상태를 업데이트합니다.
- **사용자**는 `axton start`로 웹 칸반 보드를 띄워 실시간으로 진행 상황을 확인합니다.
- 여러 프로젝트(워크스페이스) 간 전환을 지원합니다.

### 사용자 경험 흐름

```bash
# 사용자: 설치 & 실행
npx axton start                    # API 서버 + 웹 UI 동시 시작 → 브라우저 자동 오픈

# Agent: 작업 관리 (별도 터미널)
npx axton-agent workspace create --name "my-project"
npx axton-agent task create --title "인증 구현" --goal "JWT 인증 추가"
npx axton-agent task update <id> --status in_progress --progress 30
npx axton-agent task update <id> --status done
```

---

## 2. 아키텍처

```
┌────────────────┐     ┌───────────────────┐     ┌──────────────────┐
│  axton-agent   │────>│  Hono API Server  │<────│  Next.js (내장)   │
│  (Agent CLI)   │     │  (REST+WebSocket) │     │  (칸반 보드)      │
└────────────────┘     └────────┬──────────┘     └──────────────────┘
                                │                          │
                         ┌──────┴──────┐         axton start로
                         │   SQLite    │         함께 실행됨
                         │  (WAL mode) │
                         └─────────────┘
```

- `axton start` = Hono API 서버 + 빌드된 Next.js 정적 파일 서빙을 동시에 시작
- `axton-agent` = Agent 전용 경량 CLI, API 서버에 HTTP 요청으로 통신
- 모든 데이터는 `~/.axton/data.db` (SQLite WAL 모드)에 저장
- web/cli는 DB에 직접 접근하지 않으며, 반드시 API를 경유

---

## 3. npm 패키지 배포 구조

| npm 패키지명 | bin 이름 | 설명 |
|---|---|---|
| `axton` | `axton` | 사용자용 — `axton start`로 서버+UI 실행 |
| `axton-agent` | `axton-agent` | Agent용 — 작업 상태 업데이트 CLI |

- `axton` 패키지: 빌드된 Next.js 정적 파일 + Hono 서버 포함
- `axton-agent` 패키지: 경량 HTTP 클라이언트만 포함 (빠른 설치/실행)

---

## 4. 기술 스택

| 영역 | 선택 | 이유 |
|---|---|---|
| 모노레포 | pnpm workspaces + Turborepo | 빌드 캐싱, 의존성 그래프 자동 해석 |
| 백엔드 | Hono + @hono/node-server | 경량(14KB), 내장 WebSocket, RPC 클라이언트로 E2E 타입 안전 |
| ORM | Drizzle ORM + better-sqlite3 | 제로 런타임 오버헤드, 스키마=타입, drizzle-zod 연동 |
| CLI | Commander.js | 경량, 서브커맨드 지원 |
| 프론트엔드 | Next.js + TailwindCSS + shadcn/ui | React 생태계 표준 |
| 검증 | Zod (전 앱 공유) | 단일 스키마로 백엔드/프론트/CLI 검증 통일 |
| DnD | @dnd-kit/core + @dnd-kit/sortable | 모던, React 18+ 지원 |
| 실시간 | Hono WebSocket (@hono/node-ws) | 별도 라이브러리 불필요 |
| 빌드 | tsup | 각 패키지 번들링 |

### 주요 기술 선택 근거

**왜 SQLite인가 (Obsidian/Markdown 제외)**
- 여러 Agent가 동시에 쓸 때 Markdown은 데이터 경합/손상 위험이 큼
- 상태별 쿼리에 파일 전체 파싱 필요 → 성능 저하
- 트랜잭션 보장 없음

**왜 SQLite인가 (PostgreSQL/MySQL 제외)**
- 단일 사용자 로컬 도구에 DB 서버 운영은 과도한 오버헤드
- SQLite WAL 모드로 동시 읽기/쓰기 충분히 지원

**왜 Hono인가 (Express/Fastify 제외)**
- `hono/client`로 프론트엔드와 E2E 타입 안전 (코드 생성 없이)
- 내장 WebSocket 지원
- 14KB 경량

**왜 Drizzle인가 (Prisma 제외)**
- Prisma는 ~4MB 쿼리 엔진 바이너리 → CLI 시작 속도 저하
- Drizzle은 스키마가 곧 타입 → 공유 패키지로 전 앱에서 타입 안전
- `drizzle-zod`로 Zod 스키마 자동 생성

---

## 5. 모노레포 구조

```
axton/
├── package.json              # 루트 (pnpm workspace + turbo 스크립트)
├── pnpm-workspace.yaml
├── turbo.json
├── tsconfig.base.json
├── .gitignore
├── CLAUDE.md
│
├── packages/
│   ├── tsconfig/             # 공유 tsconfig 프리셋
│   │   ├── package.json
│   │   ├── base.json
│   │   ├── node.json
│   │   └── nextjs.json
│   │
│   ├── shared-types/         # 공유 타입 + Zod 스키마
│   │   ├── package.json      # @axton/shared-types
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── index.ts
│   │       ├── task.ts       # 작업 Zod 스키마 + TS 타입
│   │       ├── workspace.ts  # 워크스페이스 Zod 스키마 + TS 타입
│   │       ├── ws-messages.ts # WebSocket 메시지 타입
│   │       └── enums.ts      # TaskStatus, Priority 등
│   │
│   └── db/                   # Drizzle 스키마 + 마이그레이션
│       ├── package.json      # @axton/db
│       ├── tsconfig.json
│       ├── drizzle.config.ts
│       └── src/
│           ├── index.ts
│           ├── schema/
│           │   ├── index.ts
│           │   ├── workspaces.ts
│           │   └── tasks.ts
│           ├── migrations/
│           └── seed.ts
│
└── apps/
    ├── server/               # Hono API 서버 + 정적 파일 서빙
    │   ├── package.json      # name: axton, bin: { "axton": "./dist/cli.js" }
    │   ├── tsconfig.json
    │   └── src/
    │       ├── cli.ts        # "axton start" 진입점
    │       ├── server.ts     # Hono 서버 (API + 정적 파일)
    │       ├── app.ts        # Hono 앱 (AppType export)
    │       ├── routes/
    │       │   ├── workspaces.ts
    │       │   ├── tasks.ts
    │       │   └── ws.ts
    │       ├── services/
    │       │   ├── workspace-service.ts
    │       │   └── task-service.ts
    │       ├── ws/
    │       │   └── manager.ts  # WebSocket 연결 관리 + 브로드캐스트
    │       └── db/
    │           └── client.ts   # Drizzle 클라이언트 + WAL 설정
    │
    ├── web/                  # Next.js 프론트엔드
    │   ├── package.json      # @axton/web
    │   ├── next.config.ts    # output: "export" (정적 빌드)
    │   ├── tailwind.config.ts
    │   ├── components.json   # shadcn/ui
    │   └── src/
    │       ├── app/
    │       │   ├── layout.tsx
    │       │   ├── page.tsx              # 대시보드
    │       │   └── workspace/
    │       │       └── [id]/
    │       │           └── page.tsx      # 칸반 보드
    │       ├── components/
    │       │   ├── ui/                   # shadcn/ui
    │       │   ├── board/
    │       │   │   ├── kanban-board.tsx  # 칸반 보드 컨테이너
    │       │   │   ├── task-column.tsx   # 상태별 컬럼
    │       │   │   └── task-card.tsx     # 작업 카드
    │       │   ├── workspace/
    │       │   │   └── workspace-switcher.tsx
    │       │   └── task/
    │       │       ├── task-detail.tsx   # 작업 상세 패널
    │       │       └── goal-progress.tsx # 목표 + 진행률
    │       ├── hooks/
    │       │   ├── use-websocket.ts      # WebSocket 자동 재연결
    │       │   └── use-tasks.ts          # 작업 데이터 훅
    │       └── lib/
    │           ├── api-client.ts         # Hono RPC 클라이언트
    │           └── utils.ts
    │
    └── agent-cli/            # Agent 전용 CLI
        ├── package.json      # name: axton-agent, bin: { "axton-agent": "./dist/index.js" }
        ├── tsconfig.json
        └── src/
            ├── index.ts      # Commander 진입점
            ├── commands/
            │   ├── task.ts
            │   ├── workspace.ts
            │   └── config.ts
            └── lib/
                ├── api-client.ts  # HTTP 클라이언트
                └── config.ts      # ~/.axton/config.json
```

### 의존성 그래프

```
@axton/tsconfig             (리프 — 의존성 없음)
       │
       v
@axton/shared-types         (zod)
       │
       v
@axton/db                   (shared-types, drizzle-orm, better-sqlite3, drizzle-zod)
       │
       ├──> axton (server)   (db, shared-types, hono, @hono/node-server, @hono/node-ws)
       │
       ├──> @axton/web       (shared-types만 — db 직접 의존 안 함)
       │
       └──> axton-agent      (shared-types만 — db 직접 의존 안 함)
```

---

## 6. 데이터 모델

### workspaces 테이블

| 필드 | 타입 | 설명 |
|---|---|---|
| id | text (ULID) | PK |
| name | text | 워크스페이스 이름 (unique) |
| description | text | 설명 (nullable) |
| createdAt | text (ISO) | 생성일 |
| updatedAt | text (ISO) | 수정일 |

### tasks 테이블

| 필드 | 타입 | 설명 |
|---|---|---|
| id | text (ULID) | PK |
| workspaceId | text (FK) | 워크스페이스 참조 |
| title | text | 작업 제목 |
| description | text | 상세 설명 (nullable, markdown) |
| status | text | backlog / todo / in_progress / review / done |
| priority | text | low / medium / high / urgent |
| goal | text | 원래 작업 목표 (nullable) |
| progress | integer | 0-100 진행률 |
| assignee | text | 담당 Agent ID (nullable) |
| sortOrder | integer | 칸반 컬럼 내 정렬 |
| createdAt | text (ISO) | 생성일 |
| updatedAt | text (ISO) | 수정일 |

### task_updates 테이블 (감사 로그)

| 필드 | 타입 | 설명 |
|---|---|---|
| id | text (ULID) | PK |
| taskId | text (FK) | 작업 참조 |
| field | text | 변경된 필드명 |
| oldValue | text | 이전 값 (nullable) |
| newValue | text | 새 값 (nullable) |
| source | text | cli / web / api |
| createdAt | text (ISO) | 타임스탬프 |

### SQLite WAL 설정

```typescript
const sqlite = new Database(dbPath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("busy_timeout = 5000");
sqlite.pragma("foreign_keys = ON");
```

---

## 7. API 설계

### REST 엔드포인트

```
GET/POST       /api/workspaces
GET/PATCH/DEL  /api/workspaces/:id

GET/POST       /api/workspaces/:wsId/tasks
GET/PATCH/DEL  /api/workspaces/:wsId/tasks/:id
PATCH          /api/workspaces/:wsId/tasks/reorder

GET            /*    (Next.js 정적 파일 서빙)
```

### WebSocket 엔드포인트

```
WS  /ws/:wsId
```

- 클라이언트가 워크스페이스에 연결하면, 해당 워크스페이스의 작업 변경을 실시간으로 수신
- 메시지 타입: `task_created`, `task_updated`, `task_deleted`, `task_reordered`
- 서버는 `Map<workspaceId, Set<WSContext>>`로 연결 관리

---

## 8. CLI 커맨드

### `axton` (사용자용)

```bash
axton start [--port 3456] [--no-open]   # 서버+UI 시작, 브라우저 자동 오픈
axton stop                               # 서버 중지
```

### `axton-agent` (Agent용)

```bash
# 작업 관리
axton-agent task create --title "인증 구현" --goal "JWT 인증 추가" [--workspace my-project]
axton-agent task update <id> --status in_progress --progress 30
axton-agent task update <id> --status done
axton-agent task list [--status in_progress] [--workspace my-project]
axton-agent task show <id>

# 워크스페이스
axton-agent workspace create --name "my-project"
axton-agent workspace list
axton-agent workspace switch <name>

# 설정
axton-agent config set api-url http://localhost:3456
axton-agent config set workspace <name>
```

### 설정/데이터 디렉토리

```
~/.axton/
├── config.json    # axton-agent 설정 (api-url, 현재 workspace)
└── data.db        # SQLite 데이터베이스
```

---

## 9. `axton start` 동작 방식

```typescript
// apps/server/src/cli.ts (의사 코드)
program
  .command("start")
  .option("-p, --port <port>", "서버 포트", "3456")
  .option("--no-open", "브라우저 자동 오픈 비활성화")
  .action(async (options) => {
    // 1. ~/.axton/ 디렉토리 생성 (없으면)
    // 2. DB 마이그레이션 자동 실행
    // 3. Hono 서버 시작 (API + 빌드된 Next.js 정적 파일 서빙)
    // 4. 브라우저 오픈: http://localhost:{port}
    // 5. 터미널에 상태 출력
  });
```

Next.js를 `output: "export"`로 정적 빌드 → `axton` 패키지에 포함 → Hono 서버가 정적 파일로 서빙. Next.js 서버 프로세스 불필요.

---

## 10. 구현 단계

### Phase 1: 모노레포 기반 구축

- 루트 설정: `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json`, `.gitignore`
- `packages/tsconfig/` — base, node, nextjs 프리셋
- `packages/shared-types/` — TaskStatus, Priority enum, Zod 스키마
- `packages/db/` — Drizzle 스키마, WAL 설정, 마이그레이션
- **검증**: `pnpm build` 전체 성공

### Phase 2: 백엔드 API

- Hono 앱 + 워크스페이스/작업 CRUD 라우트
- Zod 검증 (@hono/zod-validator)
- task_updates 감사 로깅
- reorder 엔드포인트
- WebSocket 매니저 (워크스페이스별 방, 변경 시 브로드캐스트)
- **검증**: curl로 전체 CRUD 테스트

### Phase 3: Agent CLI

- Commander 설정 + task, workspace, config 서브커맨드
- HTTP 클라이언트 (API 호출)
- 테이블/JSON 출력 포맷
- **검증**: `axton-agent task create` → `axton-agent task update <id> --status done`

### Phase 4: 프론트엔드 칸반 보드

- Next.js + TailwindCSS + shadcn/ui 초기화 (output: "export")
- Hono RPC 클라이언트 연동
- 워크스페이스 전환 사이드바
- 칸반 보드 (@dnd-kit 드래그앤드롭)
- 작업 상세 패널 (목표, 진행률, 로그 타임라인)
- **검증**: 빌드 후 서버에서 정적 파일 서빙 확인

### Phase 5: `axton start` 통합

- `axton start` CLI → 서버 시작 + 정적 파일 서빙 + 브라우저 오픈
- DB 자동 마이그레이션
- WebSocket 실시간 연동
- **검증**: `axton start` 한 번으로 전체 동작

### Phase 6: 완성도

- useWebSocket 훅 (자동 재연결)
- 대시보드 (워크스페이스 카드, 진행률 차트)
- 로딩 스켈레톤, 빈 상태, 에러 처리
- 반응형 디자인
- **검증**: E2E — `axton-agent` CLI 업데이트 → 브라우저 실시간 반영

---

## 11. 검증 방법

1. `pnpm build` — 전체 모노레포 빌드 성공
2. `axton start` — 서버 시작 + 브라우저 오픈 (`http://localhost:3456`)
3. `axton-agent workspace create` + `axton-agent task create` → 웹에서 확인
4. `axton-agent task update --status done` → 웹에서 실시간 반영
5. 칸반 드래그앤드롭 → 상태 변경 API 호출 확인

---

## 12. 핵심 파일

| 파일 | 역할 |
|---|---|
| `turbo.json` | 빌드/개발 오케스트레이션 |
| `packages/shared-types/src/task.ts` | 전체 데이터 모델 정의 (Zod 스키마) |
| `packages/db/src/schema/tasks.ts` | Drizzle 테이블 정의 |
| `apps/server/src/cli.ts` | `axton start` 진입점 |
| `apps/server/src/app.ts` | Hono 앱 + AppType export |
| `apps/server/src/ws/manager.ts` | WebSocket 연결 관리 (실시간 핵심) |
| `apps/web/src/components/board/kanban-board.tsx` | 칸반 보드 UI (UX 핵심) |
| `apps/agent-cli/src/commands/task.ts` | Agent 작업 관리 커맨드 |
