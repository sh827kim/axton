# Axton npm 배포 준비 SPEC

## 1. 목적

`axton`, `axton-agent` 두 패키지를 실제 npm 공개 배포 가능한 상태로 정리한다.

## 2. 문제 정의

현재 상태의 주요 문제는 다음과 같다.

- 두 공개 대상 패키지가 `private: true` 상태다.
- `workspace:*` 내부 패키지 의존성이 공개 패키지 매니페스트에 그대로 남아 있다.
- 패키지 메타데이터(`repository`, `homepage`, `bugs`, `license`, `keywords`, `engines`)가 부족하다.
- 배포 사용자가 참고할 패키지별 README가 없다.
- `npm pack` 기준 산출물 검증 경로가 없다.

## 3. 요구사항

### FR-1. 공개 패키지 식별

- `apps/server`는 npm 패키지 `axton`으로 배포 가능해야 한다.
- `apps/agent-cli`는 npm 패키지 `axton-agent`로 배포 가능해야 한다.

### FR-2. 공개 패키지 메타데이터

- 두 패키지는 `private: false` 상태여야 한다.
- 두 패키지는 `version`, `description`, `license`, `repository`, `homepage`, `bugs`, `keywords`, `engines`, `publishConfig`를 가져야 한다.

### FR-3. 설치 가능성

- 퍼블리시 산출물 설치 시 `workspace:*` 의존성 때문에 실패하면 안 된다.
- `axton` 패키지 설치 후 `axton start` 실행 경로가 유지되어야 한다.
- `axton-agent` 패키지 설치 후 `axton-agent ...` 실행 경로가 유지되어야 한다.

### FR-4. 빌드/패키징

- `pnpm --filter axton build`
- `pnpm --filter axton-agent build`
- `pnpm --filter axton pack`
- `pnpm --filter axton-agent pack`

위 경로가 모두 성공해야 한다.

## 4. 설계 원칙

- 공개 패키지는 2개 유지
- 내부 패키지(`@axton/db`, `@axton/shared-types`, `@axton/tsconfig`)는 계속 private 유지 가능
- 공개 패키지는 내부 패키지 의존성을 publish 시점에 외부로 노출하지 않도록 번들링 또는 의존성 제거로 정리

## 5. 완료 기준

- 두 공개 패키지의 `package.json`이 npm 공개 배포 기준을 만족한다.
- `npm pack` 결과물에 실행 파일과 README가 포함된다.
- 문서가 `npx`, 전역 설치, 직접 실행 방식의 차이를 명확히 설명한다.
