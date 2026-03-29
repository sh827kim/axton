# Axton 모노레포 부트스트랩 SPEC

## 1. 목적

중단된 초기 모노레포 구성을 다시 이어서, 아래 목표를 충족하는 실행 가능한 워크스페이스를 만든다.

- `pnpm install` 이후 루트에서 워크스페이스 전체를 한 번에 빌드할 수 있어야 한다.
- `packages/*`, `apps/*` 구조가 실제 파일과 설정으로 존재해야 한다.
- 서버, 웹, Agent CLI가 최소 기능 수준으로 서로 연결되어야 한다.
- 향후 기능 확장을 위한 공통 타입, DB 접근 계층, 빌드 파이프라인이 정리되어야 한다.

## 2. 범위

### 포함

- Turborepo + pnpm workspace 루트 스크립트 정비
- 공통 TypeScript 설정 정비
- `packages/db` 구현
- `apps/server`, `apps/web`, `apps/agent-cli` 초기 구현
- 최소 단위 테스트 추가
- 개발자용 문서 업데이트

### 제외

- 칸반 UI 완성
- WebSocket 실시간 동기화
- 인증/권한
- 정교한 마이그레이션 운영 체계

## 3. 기능 요구사항

### FR-1. 루트 워크스페이스

- 루트에서 `pnpm build`, `pnpm typecheck`, `pnpm test`를 실행할 수 있어야 한다.
- Turborepo는 의존 패키지 빌드 순서를 자동으로 맞춰야 한다.

### FR-2. 공유 타입 패키지

- 워크스페이스, 작업, 상태 값, 요청 스키마를 `@axton/shared-types`에서 제공해야 한다.
- 서버와 CLI는 해당 패키지를 직접 사용해야 한다.

### FR-3. DB 패키지

- SQLite 파일 경로를 일관되게 계산해야 한다.
- 앱 시작 시 필요한 테이블을 생성할 수 있어야 한다.
- 워크스페이스/작업 CRUD의 최소 집합을 제공해야 한다.

### FR-4. 서버 앱

- `axton start` 명령으로 HTTP 서버를 띄울 수 있어야 한다.
- `/health`, `/api/meta`, `/api/workspaces`, `/api/workspaces/:workspaceId/tasks`, `/api/tasks/:taskId` 엔드포인트를 제공해야 한다.
- 빌드된 웹 산출물이 있으면 정적 파일을 서빙해야 한다.

### FR-5. 웹 앱

- 정적 빌드 가능한 Next.js 앱이어야 한다.
- 런타임에 서버 API를 호출해 워크스페이스/작업 요약을 표시해야 한다.

### FR-6. Agent CLI 앱

- `workspace create`, `workspace list`, `workspace switch`
- `task create`, `task list`, `task update`
- 설정 파일(`~/.axton/config.json`)을 읽고 쓸 수 있어야 한다.

## 4. 비기능 요구사항

- 전 패키지는 TypeScript ESM 기준으로 맞춘다.
- 서버와 CLI는 공유 패키지 외에 서로 직접 소스에 의존하지 않는다.
- 테스트는 최소한 공유 스키마와 DB 유틸리티를 검증해야 한다.

## 5. 완료 기준

- 루트 설치 후 전체 빌드가 성공한다.
- 최소 한 번의 서버 시작 경로가 준비된다.
- CLI가 서버 API와 통신하는 코드 경로를 가진다.
- 문서와 실제 디렉토리 구조가 크게 어긋나지 않는다.
