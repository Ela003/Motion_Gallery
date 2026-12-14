import { openDB, type DBSchema } from "idb";
import type { MotionProject } from "../types";

interface MotionStudioDB extends DBSchema {
  projects: {
    key: string;
    value: MotionProject;
    indexes: { "by-updated": number };
  };
  settings: { key: string; value: unknown };
}

const database = openDB<MotionStudioDB>("motion-studio", 2, {
  upgrade(db) {
    if (!db.objectStoreNames.contains("projects")) {
      const projects = db.createObjectStore("projects", { keyPath: "id" });
      projects.createIndex("by-updated", "updatedAt");
    }
    if (!db.objectStoreNames.contains("settings")) db.createObjectStore("settings");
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

export async function getSetting<T>(key: string): Promise<T | undefined> {
  return (await database).get("settings", key) as Promise<T | undefined>;
}

export async function saveSetting<T>(key: string, value: T): Promise<void> {
  await (await database).put("settings", value, key);
}
