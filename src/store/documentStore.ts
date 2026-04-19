import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

export interface DocumentState {
  xml: string
  selectedIds: string[]
  lockedIds: string[]
  isDirty: boolean
  iframeReady: boolean
}

export interface DocumentActions {
  setXml: (xml: string) => void
  loadXml: (xml: string) => void
  setSelectedIds: (selectedIds: string[]) => void
  toggleLock: (id: string) => void
  setIframeReady: (iframeReady: boolean) => void
  markSaved: () => void
  resetDocument: () => void
}

export type DocumentStore = DocumentState & DocumentActions

const initialState: DocumentState = {
  xml: '',
  selectedIds: [],
  lockedIds: [],
  isDirty: false,
  iframeReady: false,
}

export const useDocumentStore = create<DocumentStore>()(
  devtools(
    (set) => ({
      ...initialState,
      setXml: (xml: string) => {
        set(
          (state) => ({
            xml,
            isDirty: state.xml !== xml ? true : state.isDirty,
          }),
          false,
          'document/setXml',
        )
      },
      loadXml: (xml: string) => {
        set(
          {
            xml,
            isDirty: false,
            selectedIds: [],
            lockedIds: [],
          },
          false,
          'document/loadXml',
        )
      },
      setSelectedIds: (selectedIds: string[]) => {
        set({ selectedIds }, false, 'document/setSelectedIds')
      },
      toggleLock: (id: string) => {
        set(
          (state) => {
            const lockedIds = state.lockedIds.includes(id)
              ? state.lockedIds.filter((lockedId) => lockedId !== id)
              : [...state.lockedIds, id]

            return { lockedIds }
          },
          false,
          'document/toggleLock',
        )
      },
      setIframeReady: (iframeReady: boolean) => {
        set({ iframeReady }, false, 'document/setIframeReady')
      },
      markSaved: () => {
        set({ isDirty: false }, false, 'document/markSaved')
      },
      resetDocument: () => {
        set({ ...initialState }, false, 'document/resetDocument')
      },
    }),
    { name: 'document-store' },
  ),
)
