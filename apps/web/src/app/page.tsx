import { WorkspaceDashboard } from "@/components/workspace-dashboard";

export default function HomePage() {
  return (
    <main className="shell">
      <section className="hero">
        <p className="eyebrow">Axton Monorepo Bootstrap</p>
        <h1>서버, 웹, Agent CLI를 한 워크스페이스로 다시 묶었습니다.</h1>
        <p className="lead">
          지금 단계에서는 화려한 칸반 UI보다, 실제로 빌드되고 연결되는 구조를
          우선 확립합니다. 아래 대시보드는 런타임에 Axton API를 호출해 현재
          워크스페이스와 작업 상태를 보여줍니다.
        </p>
      </section>
      <WorkspaceDashboard />
    </main>
  );
}
