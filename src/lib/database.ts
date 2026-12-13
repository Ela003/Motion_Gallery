import { openDB, type DBSchema } from "idb";
import type { MotionProject } from "../types";

interface MotionStudioDB extends DBSchema {
  projects: {
    key: string;
    value: MotionProject;
    indexes: { "by-updated": number };
  };
}

const database = openDB<MotionStudioDB>("motion-studio", 1, {
  upgrade(db) {
    const projects = db.createObjectStore("projects", { keyPath: "id" });
    projects.createIndex("by-updated", "updatedAt");
  },
});

export async function listProjects(): Promise<MotionProject[]> {
  return (await database).getAllFromIndex("projects", "by-updated");
}

export async function saveProject(project: MotionProject): Promise<void> {
  await (await database).put("projects", project);
}

export async function removeProject(id: string): Promise<void> {
  await (await database).delete("projects", id);
}
