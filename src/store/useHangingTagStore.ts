import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface HangingTagState {
  exists: boolean;
  name: string;
  createTag: (name?: string) => void;
  updateName: (name: string) => void;
  deleteTag: () => void;
}

export const useHangingTagStore = create<HangingTagState>()(persist((set) => ({
  exists: true,
  name: "ELA",
  createTag: (name = "ELA") => set({ exists: true, name: name.trim().toUpperCase() || "ELA" }),
  updateName: (name) => set((state) => state.exists ? { name: name.trim().toUpperCase() || state.name } : state),
  deleteTag: () => set({ exists: false }),
}), {
  name: "motion-studio-hanging-tag",
  storage: createJSONStorage(() => localStorage),
}));
