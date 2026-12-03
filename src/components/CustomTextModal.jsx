import { useEffect, useState } from 'react'
import Modal from './Modal'
import { Button, Kbd } from './ui'
import { customTextToWords } from '../lib/words'

const SAMPLES = [
  'Typing is a skill that rewards patience. Focus on accuracy first, keep a steady rhythm, and speed will follow naturally over time.',
  'The quick test of any keyboard is not how fast you can go for ten seconds, but how calmly you can keep going for two minutes.',
  'function greet(name) { return `Hello, ${name}!`; } const list = [1, 2, 3].map((n) => n * 2);',
]

export default function CustomTextModal({ open, onClose, value, onSave }) {
  const [text, setText] = useState(value)
  useEffect(() => {
    if (open) setText(value)
  }, [open, value])

  const words = customTextToWords(text)
  const submit = () => {
    if (!words.length) return
    onSave(words.join(' '))
  }

  return (
    <Modal open={open} onClose={onClose} title="Custom text">
      <div className="p-5">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
              e.preventDefault()
              submit()
            }
          }}
          rows={8}
          placeholder="Paste or write any text you want to practise…"
          className="focus-ring w-full resize-y rounded-xl border border-border bg-surface-2 p-4 font-mono text-sm leading-relaxed text-text placeholder:text-sub"
        />
        <div className="mt-2 flex items-center justify-between text-xs text-sub">
          <span>
            {words.length} words · {words.join(' ').length} characters
          </span>
          <span>
            <Kbd>Ctrl</Kbd> + <Kbd>Enter</Kbd> to start
          </span>
        </div>
        <div className="mt-4">
          <div className="mb-2 text-xs font-semibold tracking-wider text-sub uppercase">Samples</div>
          <div className="flex flex-wrap gap-2">
            {SAMPLES.map((s, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setText(s)}
                className="focus-ring rounded-lg bg-surface-2 px-3 py-1.5 text-xs text-sub transition-colors hover:text-text"
              >
                {['Practice tip', 'Endurance', 'Code snippet'][i]}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!words.length}>
            Save & start
          </Button>
        </div>
      </div>
    </Modal>
  )
}
