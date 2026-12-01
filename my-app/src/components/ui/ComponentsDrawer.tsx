/**
 * ComponentsDrawer — Left overlay drawer inside the 3D studio stage,
 * matching learn-esp32.vercel.app's Components explorer.
 */

import { useMemo, useState } from 'react'
import { componentRegistry } from '../../engine/componentRegistry.ts'
import type { LessonSceneConfig } from '../../engine/lessonScenes.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'

export function ComponentsDrawer({ scene }: { scene: LessonSceneConfig }) {
  const [scope, setScope] = useState<'scene' | 'all'>('scene')
  const selectedId = useSimulatorStore((s) => s.selectedComponentId)
  const setSelected = useSimulatorStore((s) => s.setSelectedComponent)
  const dispatchCamera = useSimulatorStore((s) => s.dispatchCamera)
  const setActiveDrawer = useSimulatorStore((s) => s.setActiveDrawer)

  const sceneItems = useMemo(() => {
    return scene.components
      .map((inst) => ({
        instance: inst,
        def: componentRegistry.get(inst.definitionId),
      }))
      .filter((entry): entry is { instance: typeof entry.instance; def: NonNullable<typeof entry.def> } => Boolean(entry.def))
  }, [scene])

  const allItems = useMemo(() => componentRegistry.all(), [])

  return (
    <aside className="stage-drawer" aria-label="Components library">
      <div className="stage-drawer-head">
        <div>
          <h2>COMPONENTS</h2>
          <span className="drawer-count">
            {scope === 'scene' ? `${sceneItems.length} in view` : `${allItems.length} in library`}
          </span>
        </div>
        <button type="button" className="mini-close-btn" onClick={() => setActiveDrawer('none')} aria-label="Close components drawer">
          ×
        </button>
      </div>

      <div className="drawer-scope-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={scope === 'scene'}
          className={scope === 'scene' ? 'is-active' : ''}
          onClick={() => setScope('scene')}
        >
          In view ({sceneItems.length})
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

      <ul className="component-drawer-list">
        {scope === 'scene'
          ? sceneItems.map(({ instance, def }) => {
              const isSelected = selectedId === instance.id
              return (
                <li key={instance.id}>
                  <button
                    type="button"
                    className={`comp-drawer-item${isSelected ? ' is-selected' : ''}`}
                    onClick={() => {
                      setSelected(instance.id)
                      dispatchCamera('focus', [
                        instance.transform.position.x,
                        instance.transform.position.y + 0.4,
                        instance.transform.position.z,
                      ])
                    }}
                  >
                    <span className="comp-crosshair" aria-hidden="true">⌖</span>
                    <span className="comp-item-copy">
                      <strong>{def.name}</strong>
                      <small>{def.description}</small>
                    </span>
                  </button>
                </li>
              )
            })
          : allItems.map((def) => (
              <li key={def.id}>
                <div className="comp-drawer-item is-catalog">
                  <span className="comp-cat-badge">{def.category.slice(0, 3).toUpperCase()}</span>
                  <span className="comp-item-copy">
                    <strong>{def.name}</strong>
                    <small>{def.description}</small>
                  </span>
                </div>
              </li>
            ))}
      </ul>
    </aside>
  )
}
