# Axton

AI Agent의 작업을 칸반 보드로 관리하는 도구.

Agent는 CLI로 작업 상태를 업데이트하고, 사용자는 웹 UI에서 실시간으로 확인합니다.

현재 저장소는 모노레포 부트스트랩 단계까지 진행되어 있으며, 서버/웹/Agent CLI의 최소 동작 경로가 연결된 상태입니다.

## 왜 Axton인가?

AI Agent(Claude Code, Cursor 등)에게 작업을 맡기면, 지금 뭘 하고 있는지 파악하기 어렵습니다.

Axton은 이 문제를 해결합니다:

- Agent가 직접 자신의 작업 상태를 보고합니다
- 사용자는 칸반 보드에서 전체 진행 상황을 한눈에 봅니다
- 여러 프로젝트를 워크스페이스로 나누어 관리합니다

## 빠른 시작

### 서버 실행 (사용자)

```bash
npm install -g axton
axton start
```

브라우저가 자동으로 열리며 현재 워크스페이스 대시보드가 표시됩니다.

### 작업 관리 (Agent)

```bash
npm install -g axton-agent

# 워크스페이스 생성
axton-agent workspace create --name "my-project"

# 작업 생성
axton-agent task create --title "인증 구현" --goal "JWT 기반 인증 시스템 추가"

# 상태 업데이트
axton-agent task update <task-id> --status in_progress --progress 30

# 완료 처리
axton-agent task update <task-id> --status done
```

전역 설치 없이 일회성 실행만 원하면 `npx axton ...`, `npx axton-agent ...` 도 사용할 수 있습니다.

## 주요 기능

### 현재 구현된 기능

- pnpm workspace + Turborepo 기반 모노레포
- `packages/shared-types` 공통 스키마/타입 공유
- `packages/db` SQLite 경로/부트스트랩/워크스페이스·작업 CRUD
- `apps/server` REST API + 정적 웹 서빙 준비
- `apps/web` 워크스페이스/작업 요약 대시보드
- `apps/agent-cli` 워크스페이스/작업 관리 CLI
- npm 공개 배포를 위한 `axton`, `axton-agent` 패키지 메타데이터 정리

### 다음 단계 예정

- 칸반 드래그앤드롭 UI
- WebSocket 실시간 반영
- 작업 상세 패널과 감사 로그 고도화

### 워크스페이스

여러 프로젝트를 독립적인 워크스페이스로 관리합니다.
웹 대시보드와 Agent CLI가 동일한 워크스페이스 데이터를 공유합니다.

### 목표 & 진행률 추적

각 작업에 원래 목표(goal)를 기록하고, 0-100% 진행률을 추적합니다.
작업 상세 패널에서 변경 이력(감사 로그)도 확인할 수 있습니다.

## CLI 레퍼런스

### `axton` (사용자용)

```bash
axton start [--port 3456] [--no-open]   # 서버 + UI 시작
```

### `axton-agent` (Agent용)

```bash
# 작업
axton-agent task create --title "..." --goal "..." [--workspace <name>]
axton-agent task update <id> --status <status> [--progress <0-100>]
axton-agent task list [--workspace <name>]

# 워크스페이스
axton-agent workspace create --name "..."
axton-agent workspace list
axton-agent workspace switch --name "..."

# 설정
axton-agent config set api-url http://localhost:3456
axton-agent config set workspace <name>
```

#### 작업 상태 값

| 상태 | 설명 |
|---|---|
| `backlog` | 백로그 |
| `todo` | 시작 대기 |
| `in_progress` | 진행 중 |
| `review` | 리뷰 대기 |
| `done` | 완료 |

#### 우선순위 값

| 우선순위 | 설명 |
|---|---|
| `low` | 낮음 |
| `medium` | 보통 |
| `high` | 높음 |
| `urgent` | 긴급 |

## 기술 스택

- **모노레포**: pnpm workspaces + Turborepo
- **백엔드**: Hono + SQLite (Drizzle ORM)
- **프론트엔드**: Next.js App Router
- **CLI**: Commander.js
- **검증**: Zod (전 앱 공유)
- **테스트**: Vitest

전체 TypeScript로 작성되었습니다.

## 프로젝트 구조

```
axton/
├── packages/
│   ├── tsconfig/         # 공유 TypeScript 설정
│   ├── shared-types/     # 공유 타입 + Zod 스키마
│   └── db/               # Drizzle 스키마 + 마이그레이션
└── apps/
    ├── server/           # Hono API 서버 (npm: axton)
    ├── web/              # Next.js 프론트엔드
    └── agent-cli/        # Agent CLI (npm: axton-agent)
```

## 개발 환경

### 필수 조건

- Node.js 18+
- pnpm 9+

### 설치 & 실행

```bash
# 의존성 설치
pnpm install

# 빌드
pnpm build

# 타입 검사
pnpm typecheck

# 테스트
pnpm test
```

### 데이터 디렉토리

```
~/.axton/
├── config.json    # CLI 설정
└── data.db        # SQLite 데이터베이스
```

## 상세 계획

구현 계획, 아키텍처 결정 근거, 데이터 모델 상세는 [docs/PLAN.md](docs/PLAN.md)를 참고하세요.
이번 부트스트랩 범위는 [docs/SPEC.monorepo-bootstrap.md](docs/SPEC.monorepo-bootstrap.md)에 정리되어 있습니다.
배포 준비 범위는 [docs/SPEC.npm-publish-prep.md](docs/SPEC.npm-publish-prep.md)에 정리되어 있습니다.

## License

MIT
