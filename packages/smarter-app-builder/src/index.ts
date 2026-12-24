/**
 * Smarter App Builder, as components: the console renders AppBuilderProjects at /app-builder, and AppBuilderProject at
 * /app-builder/:id. main.tsx is the package's development page only.
 *
 * The package's source uses relative imports, so that the console's build can import it.
 */
export { AppBuilderProjects } from "./Projects";
export type { AppBuilderProjectsProps } from "./Projects";
export { AppBuilderProject } from "./Project";
export type { AppBuilderProjectProps } from "./Project";
