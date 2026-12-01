/**
 * ComponentsDrawer — Floating Components flyout matching https://learn-esp32.vercel.app/
 * with live 3D hardware parts in view, green focus crosshair badges, "N in view" counter,
 * full library catalog tab, and click-to-focus 3D camera action.
 */

import { useMemo, useState } from 'react'
import { componentRegistry } from '../../engine/componentRegistry.ts'
import type { LessonSceneConfig } from '../../engine/lessonScenes.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { useSandboxStore } from '../../store/useSandboxStore.ts'

function FocusCrosshairIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" />
    </svg>
  )
}

export function ComponentsDrawer({ scene }: { scene: LessonSceneConfig }) {
  const [scope, setScope] = useState<'scene' | 'all'>('scene')
  const sandboxMode = useSandboxStore((s) => s.sandboxMode)
  const selectedId = useSimulatorStore((s) => s.selectedComponentId)
  const selectedStagePart = useSimulatorStore((s) => s.selectedStagePart)
  const stageParts = useSimulatorStore((s) => s.stageParts)
  const setSelected = useSimulatorStore((s) => s.setSelectedComponent)
  const dispatchCamera = useSimulatorStore((s) => s.dispatchCamera)
  const dispatchStageAction = useSimulatorStore((s) => s.dispatchStageAction)
  const setActiveDrawer = useSimulatorStore((s) => s.setActiveDrawer)

  const fallbackSceneItems = useMemo(() => {
    return scene.components
      .map((inst) => ({
        instance: inst,
        def: componentRegistry.get(inst.definitionId),
      }))
      .filter((entry): entry is { instance: typeof entry.instance; def: NonNullable<typeof entry.def> } => Boolean(entry.def))
  }, [scene])

  const useLiveStageParts = !sandboxMode && stageParts.length > 0
  const inViewCount = useLiveStageParts ? stageParts.length : fallbackSceneItems.length
  const allItems = useMemo(() => componentRegistry.all(), [])

  return (
    <aside
      className="flyout stage-drawer"
      data-kind="parts"
      style={{ ['--top' as string]: '108px' }}
      aria-label="Components library"
    >
      <header className="flyout-head">
        <h2>Components</h2>
        <span>{scope === 'scene' ? `${inViewCount} in view` : `${allItems.length} in library`}</span>
        <button
          type="button"
          className="mini-close-btn"
          onClick={() => setActiveDrawer('none')}
          aria-label="Close components drawer"
        >
          ×
        </button>
      </header>

      <div className="drawer-scope-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={scope === 'scene'}
          className={scope === 'scene' ? 'is-active' : ''}
          onClick={() => setScope('scene')}
        >
          In view ({inViewCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={scope === 'all'}
          className={scope === 'all' ? 'is-active' : ''}
          onClick={() => setScope('all')}
        >
          Full library ({allItems.length})
        </button>
      </div>

      <ul className="fly-list">
        {scope === 'scene' ? (
          useLiveStageParts ? (
            stageParts.map((part) => {
              const isSelected = selectedStagePart?.id === part.id
              return (
                <li key={part.id}>
                  <button
                    type="button"
                    className={`comp-drawer-item${isSelected ? ' is-current is-selected' : ''}`}
                    onClick={() => {
                      dispatchStageAction('focusPart', part.id)
                    }}
                  >
                    <span className="fly-num" aria-hidden="true">
                      <FocusCrosshairIcon />
                    </span>
                    <span className="fly-text">
                      <b>{part.name}</b>
                      <small>{part.desc}</small>
                    </span>
                  </button>
                </li>
              )
            })
          ) : (
            fallbackSceneItems.map(({ instance, def }) => {
              const isSelected = selectedId === instance.id
              return (
                <li key={instance.id}>
                  <button
                    type="button"
                    className={`comp-drawer-item${isSelected ? ' is-current is-selected' : ''}`}
                    onClick={() => {
                      setSelected(instance.id)
                      dispatchCamera('focus', [
                        instance.transform.position.x,
                        instance.transform.position.y + 0.4,
                        instance.transform.position.z,
                      ])
                    }}
                  >
                    <span className="fly-num" aria-hidden="true">
                      <FocusCrosshairIcon />
                    </span>
                    <span className="fly-text">
                      <b>{def.name}</b>
                      <small>{def.description}</small>
                    </span>
                  </button>
                </li>
              )
            })
          )
        ) : (
          allItems.map((def) => (
            <li key={def.id}>
              <button
                type="button"
                className="comp-drawer-item is-catalog"
                onClick={() => setActiveDrawer('none')}
              >
                <span className="fly-num" aria-hidden="true">
                  {def.category.slice(0, 3).toUpperCase()}
                </span>
                <span className="fly-text">
                  <b>{def.name}</b>
                  <small>{def.description}</small>
                </span>
              </button>
            </li>
          ))
        )}
      </ul>
    </aside>
  )
}
