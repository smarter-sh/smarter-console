import { useState } from "react";

import { sessionContext } from "./mocks/fixtures";
import { AppBuilderProject } from "./Project";
import { AppBuilderProjects } from "./Projects";

/** The projects, or the one that was opened. */
export function DevelopmentPage() {
  const [projectId, setProjectId] = useState<string | null>(null);
  if (!projectId) return <AppBuilderProjects sessionContext={sessionContext} onOpen={setProjectId} />;
  return (
    <div style={{ height: "100vh" }}>
      <AppBuilderProject
        key={projectId}
        sessionContext={sessionContext}
        projectId={projectId}
        onClose={() => setProjectId(null)}
        onOpen={setProjectId}
      />
    </div>
  );
}
