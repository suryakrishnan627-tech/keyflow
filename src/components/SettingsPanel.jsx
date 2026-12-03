import { useState } from 'react'
import { Check, Volume2, RotateCcw, Trash2 } from 'lucide-react'
import Modal from './Modal'
import { Button, Kbd, Segmented, Switch, cx } from './ui'
import { THEMES } from '../lib/themes'
import { playKey } from '../lib/sound'
import { useSettings } from '../context/SettingsContext'
import { useData } from '../context/DataContext'

export const FONTS = {
  jetbrains: { label: 'JetBrains Mono', css: "'JetBrains Mono'" },
  roboto: { label: 'Roboto Mono', css: "'Roboto Mono'" },
  fira: { label: 'Fira Code', css: "'Fira Code'" },
  inter: { label: 'Inter', css: "'Inter'" },
}

function Section({ title, children }) {
  return (
    <section className="border-b border-border px-5 py-5 last:border-b-0">
      <h3 className="mb-3 text-[11px] font-semibold tracking-wider text-sub uppercase">{title}</h3>
      {children}
    </section>
  )
}

const SHORTCUTS = [
  ['Tab', 'Restart / next test'],
  ['Enter', 'Next test (on results)'],
  ['Esc', 'Open / close settings'],
  ['Ctrl/Alt + ⌫', 'Delete whole word'],
  ['Alt + 1–4', 'Pick duration / word count'],
  ['Alt + M', 'Cycle mode (time, count, custom)'],
  ['Alt + D', 'Cycle difficulty'],
  ['Alt + P / N', 'Toggle punctuation / numbers'],
  ['Alt + W', 'Words ↔ sentences'],
  ['Alt + T', 'Toggle light / dark'],
  ['Alt + S / Y / K', 'Stats / daily / test page'],
]

export default function SettingsPanel({ open, onClose }) {
  const { settings: s, update, reset } = useSettings()
  const { clearAll, history } = useData()
  const [confirmClear, setConfirmClear] = useState(false)

  return (
    <Modal open={open} onClose={onClose} title="Settings" variant="drawer">
      <Section title="Theme">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => update({ theme: t.id })}
              className={cx(
                'focus-ring relative overflow-hidden rounded-xl border-2 p-2.5 text-left transition-all',
                s.theme === t.id ? 'border-main' : 'border-transparent hover:border-border',
              )}
              style={{ background: t.swatch[0] }}
              aria-pressed={s.theme === t.id}
            >
              <div className="flex gap-1">
                <span className="h-3 w-3 rounded-full" style={{ background: t.swatch[1] }} />
                <span className="h-3 w-3 rounded-full" style={{ background: t.swatch[2] }} />
              </div>
              <div className="mt-2 text-xs font-semibold" style={{ color: t.swatch[2] }}>
                {t.name}
              </div>
              {s.theme === t.id && (
                <Check size={14} className="absolute top-2 right-2" style={{ color: t.swatch[1] }} />
              )}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Typing">
        <div className="mb-3">
          <div className="mb-2 text-sm font-medium">Caret style</div>
          <Segmented
            size="sm"
            value={s.caretStyle}
            onChange={(v) => update({ caretStyle: v })}
            options={[
              { value: 'line', label: 'Line' },
              { value: 'block', label: 'Block' },
              { value: 'underline', label: 'Underline' },
            ]}
          />
        </div>
        <Switch id="smooth" label="Smooth caret" description="Glide the caret between letters" checked={s.smoothCaret} onChange={(v) => update({ smoothCaret: v })} />
        <Switch id="confidence" label="Confidence mode" description="Backspace is disabled — no corrections" checked={s.confidence} onChange={(v) => update({ confidence: v })} />
        <Switch id="focus" label="Focus mode" description="Hide navigation and options while typing" checked={s.focusMode} onChange={(v) => update({ focusMode: v })} />
      </Section>

      <Section title="Display">
        <div className="mb-3">
          <div className="mb-2 text-sm font-medium">Font</div>
          <Segmented
            size="sm"
            value={s.fontFamily}
            onChange={(v) => update({ fontFamily: v })}
            options={Object.entries(FONTS).map(([value, f]) => ({ value, label: f.label }))}
          />
        </div>
        <div className="mb-3">
          <div className="mb-2 text-sm font-medium">Font size</div>
          <Segmented
            size="sm"
            value={s.fontSize}
            onChange={(v) => update({ fontSize: v })}
            options={[
              { value: 'sm', label: 'Small' },
              { value: 'md', label: 'Medium' },
              { value: 'lg', label: 'Large' },
            ]}
          />
        </div>
        <Switch id="lwpm" label="Live WPM" checked={s.liveWpm} onChange={(v) => update({ liveWpm: v })} />
        <Switch id="lacc" label="Live accuracy" checked={s.liveAcc} onChange={(v) => update({ liveAcc: v })} />
        <Switch id="lgraph" label="Live performance graph" checked={s.liveGraph} onChange={(v) => update({ liveGraph: v })} />
      </Section>

      <Section title="Sound">
        <Switch id="sound" label="Keypress sound" description="Synthesised click on every keystroke" checked={s.sound} onChange={(v) => update({ sound: v })} />
        <div className={cx('mt-2 flex flex-wrap items-center gap-3', !s.sound && 'pointer-events-none opacity-40')}>
          <Segmented
            size="sm"
            value={s.soundType}
            onChange={(v) => {
              update({ soundType: v })
              playKey(v)
            }}
            options={[
              { value: 'click', label: 'Click' },
              { value: 'soft', label: 'Soft' },
              { value: 'mech', label: 'Mechanical' },
            ]}
          />
          <Button variant="ghost" className="px-2.5 py-1.5" onClick={() => playKey(s.soundType)}>
            <Volume2 size={15} /> Test
          </Button>
        </div>
      </Section>

      <Section title="Keyboard shortcuts">
        <ul className="space-y-2 text-sm">
          {SHORTCUTS.map(([k, d]) => (
            <li key={k} className="flex items-center justify-between gap-3">
              <span className="text-sub">{d}</span>
              <Kbd>{k}</Kbd>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Data">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={reset}>
            <RotateCcw size={15} /> Reset settings
          </Button>
          {!confirmClear ? (
            <Button variant="danger" onClick={() => setConfirmClear(true)} disabled={!history.length}>
              <Trash2 size={15} /> Clear statistics
            </Button>
          ) : (
            <div className="flex w-full items-center gap-2 rounded-xl bg-error-soft p-3 text-sm">
              <span className="flex-1 text-error">Delete all {history.length} results, bests and streaks?</span>
              <Button variant="ghost" className="px-3 py-1.5" onClick={() => setConfirmClear(false)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                className="px-3 py-1.5"
                onClick={() => {
                  clearAll()
                  setConfirmClear(false)
                }}
              >
                Delete
              </Button>
            </div>
          )}
        </div>
        <p className="mt-3 text-xs text-sub">Everything is stored locally in this browser.</p>
      </Section>
    </Modal>
  )
}
