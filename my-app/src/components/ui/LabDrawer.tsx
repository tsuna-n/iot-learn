/**
 * LabDrawer — Standalone IoT Hardware LAB Catalog Flyout (reuses shared labCatalog.ts)
 * Summons components onto a clean blank DIY Lab bench (ESP32 + Breadboard) for manual wiring.
 */

import { useEffect, useMemo, useState } from 'react'
import { useSandboxStore } from '../../store/useSandboxStore.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { ensureLabThumbnails, useThumbnailStore } from '../three/referenceStage/thumbnailStore.ts'
import {
  LAB_CATALOG,
  LAB_CATEGORY_TABS,
  type LabCategory,
  type LabHardwareItem,
} from './labCatalog.ts'

export { type LabCategory, type LabHardwareItem }

export function LabDrawer() {
  const [category, setCategory] = useState<LabCategory>('all')
  const [query, setQuery] = useState('')
  const [recentAddedKey, setRecentAddedKey] = useState<string | null>(null)

  const sandboxMode = useSandboxStore((s) => s.sandboxMode)
  const sandboxComponents = useSandboxStore((s) => s.components)
  const enterBlankBench = useSandboxStore((s) => s.enterBlankBench)
  const addComponent = useSandboxStore((s) => s.addComponent)
  const setActiveLabTab = useSandboxStore((s) => s.setActiveLabTab)

  const boardVariant = useSimulatorStore((s) => s.boardVariant)
  const setActiveDrawer = useSimulatorStore((s) => s.setActiveDrawer)
  const setSelectedComponent = useSimulatorStore((s) => s.setSelectedComponent)
  const dispatchCamera = useSimulatorStore((s) => s.dispatchCamera)
  const labUrls = useThumbnailStore((s) => s.labUrls)

  useEffect(() => {
    void ensureLabThumbnails()
  }, [])

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    return LAB_CATALOG.filter((item) => {
      if (category !== 'all' && item.category !== category) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.model.toLowerCase().includes(q) ||
        item.spec.toLowerCase().includes(q) ||
        item.definitionId.toLowerCase().includes(q)
      )
    })
  }, [category, query])

  const countsByDef = useMemo(() => {
    const map = new Map<string, number>()
    for (const c of sandboxComponents) {
      map.set(c.definitionId, (map.get(c.definitionId) ?? 0) + 1)
    }
    return map
  }, [sandboxComponents])

  const handleSummonPart = (item: LabHardwareItem) => {
    if (!sandboxMode) {
      enterBlankBench(boardVariant, 'parts')
    }
    const newId = addComponent(item.definitionId, item.props, boardVariant)
    setSelectedComponent(newId)
    setRecentAddedKey(item.key)
    dispatchCamera('reset')
  }

  return (
    <aside
      className="flyout stage-drawer lab-drawer"
      data-kind="lab"
      style={{ ['--top' as string]: '18px' }}
      aria-label="IoT Lab Hardware Catalog"
    >
      <header className="flyout-head">
        <h2>IoT Lab Catalog</h2>
        <span>{filteredItems.length} รุ่น</span>
        <button
          type="button"
          className="mini-close-btn"
          onClick={() => setActiveDrawer('none')}
          aria-label="Close IoT Lab drawer"
        >
          ×
        </button>
      </header>

      <div className="lab-drawer-bar lab-drawer-bar-2col">
        <button
          type="button"
          className="lab-bar-btn"
          onClick={() => {
            enterBlankBench(boardVariant, 'parts')
            dispatchCamera('reset')
          }}
        >
          เริ่มบอร์ดเปล่า
        </button>
        <button
          type="button"
          className="lab-bar-btn is-accent"
          onClick={() => {
            if (!sandboxMode) enterBlankBench(boardVariant, 'wire')
            else setActiveLabTab('wire')
            setActiveDrawer('none')
          }}
        >
          ไปต่อสายเอง 3D →
        </button>
      </div>

      <div className="lab-search-wrap">
        <div className="lab-search-box">
          <svg className="lab-search-icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4.5 4.5" />
          </svg>
          <input
            type="search"
            className="lab-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อ หรือ รุ่น (เช่น SG90, HC-SR04, OLED)..."
            aria-label="ค้นหาอุปกรณ์ IoT"
          />
          {query && (
            <button
              type="button"
              className="lab-search-clear"
              onClick={() => setQuery('')}
              aria-label="ล้างคำค้นหา"
            >
              ×
            </button>
          )}
        </div>
      </div>

      <div className="lab-cat-pills" role="tablist" aria-label="หมวดหมู่อุปกรณ์ IoT">
        {LAB_CATEGORY_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={category === tab.id}
            className={category === tab.id ? 'is-active' : undefined}
            onClick={(e) => {
              setCategory(tab.id)
              e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' })
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <ul className="lab-catalog-list">
        {filteredItems.map((item) => {
          const onBenchCount = sandboxMode ? (countsByDef.get(item.definitionId) ?? 0) : 0
          const justAdded = recentAddedKey === item.key
          const thumbSrc = labUrls[item.key] ?? item.thumbSvg
          const is3dReady = Boolean(labUrls[item.key])
          return (
            <li key={item.key} className="lab-part-card">
              <img
                className={`lab-part-img${is3dReady ? ' is-3d-ready' : ''}`}
                src={thumbSrc}
                alt={`${item.name} (${item.model})`}
                width={54}
                height={54}
                loading="lazy"
              />
              <div className="lab-part-meta">
                <strong className="lab-part-name">{item.name}</strong>
                <div className="lab-part-model-row">
                  <span className="lab-model-badge">รุ่น {item.model}</span>
                  <small className="lab-part-spec">{item.spec}</small>
                </div>
              </div>
              <button
                type="button"
                className={`lab-summon-btn${justAdded ? ' is-added' : ''}`}
                onClick={() => handleSummonPart(item)}
                title={`เรียก ${item.name} (${item.model}) ลงบนบอร์ด 3D`}
              >
                {justAdded ? '✓ เพิ่มอีก' : '+ เรียกต่อ'}
                {onBenchCount > 0 && <em className="lab-count-pill">×{onBenchCount}</em>}
              </button>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}
