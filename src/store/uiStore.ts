import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

export type RightPanelTab = 'structure' | 'history'

export interface UIState {
  rightPanelTab: RightPanelTab
  zoom: number
  showDiff: boolean
}

export interface UIActions {
  setRightPanelTab: (rightPanelTab: RightPanelTab) => void
  setZoom: (zoom: number) => void
  toggleShowDiff: () => void
}

export type UIStore = UIState & UIActions

export const useUIStore = create<UIStore>()(
  devtools(
    (set) => ({
      rightPanelTab: 'structure',
      zoom: 1,
      showDiff: false,
      setRightPanelTab: (rightPanelTab: RightPanelTab) => {
        set({ rightPanelTab }, false, 'ui/setRightPanelTab')
      },
      setZoom: (zoom: number) => {
        set({ zoom }, false, 'ui/setZoom')
      },
      toggleShowDiff: () => {
        set((state) => ({ showDiff: !state.showDiff }), false, 'ui/toggleShowDiff')
      },
    }),
    { name: 'ui-store' },
  ),
)
