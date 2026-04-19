import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import type { VersionRecord } from '../types'
import { useDocumentStore } from './documentStore'

export interface HistoryState {
  versions: VersionRecord[]
}

export interface HistoryActions {
  addVersion: (version: Omit<VersionRecord, 'id'>) => void
  rollbackTo: (id: string) => void
  getCurrentVersion: () => VersionRecord | null
}

export type HistoryStore = HistoryState & HistoryActions

export const useHistoryStore = create<HistoryStore>()(
  devtools(
    (set, get) => ({
      versions: [],
      addVersion: (version: Omit<VersionRecord, 'id'>) => {
        set(
          (state) => ({
            versions: [
              ...state.versions,
              {
                ...version,
                id: `v${state.versions.length + 1}`,
              },
            ],
          }),
          false,
          'history/addVersion',
        )
      },
      rollbackTo: (id: string) => {
        const targetIndex = get().versions.findIndex((version) => version.id === id)
        if (targetIndex === -1) {
          return
        }

        const targetVersion = get().versions[targetIndex]
        useDocumentStore.getState().loadXml(targetVersion.snapshot)

        set(
          (state) => ({
            versions: state.versions.slice(0, targetIndex + 1),
          }),
          false,
          'history/rollbackTo',
        )
      },
      getCurrentVersion: () => {
        const { versions } = get()
        return versions.at(-1) ?? null
      },
    }),
    { name: 'history-store' },
  ),
)
