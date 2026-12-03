import { AtSign, Hash, Clock, Type, PencilLine, AlignLeft, Quote } from 'lucide-react'
import { Chip, cx } from './ui'

const DURATIONS = [15, 30, 60, 120]
const WORD_COUNTS = [10, 25, 50, 100]
const DIFFICULTIES = [
  { value: 'easy', label: 'easy' },
  { value: 'medium', label: 'medium' },
  { value: 'hard', label: 'hard' },
]

const Divider = () => <span className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden />

/** Test configuration: content, mode, length, difficulty, punctuation & numbers. */
export default function ConfigBar({ settings, update, onEditCustom, disabled }) {
  const { mode } = settings
  return (
    <div
      className={cx(
        'mx-auto flex w-fit max-w-full flex-wrap items-center justify-center gap-y-1 rounded-2xl border border-border bg-surface px-1.5 py-1 sm:px-2 sm:py-1.5 transition-opacity duration-300',
        disabled && 'pointer-events-none opacity-0',
      )}
      aria-label="Test configuration"
    >
      {mode !== 'custom' && (
        <>
          <Chip
            active={settings.punctuation}
            onClick={() => update({ punctuation: !settings.punctuation })}
            title="Punctuation (Alt+P)"
          >
            <AtSign size={14} /> <span className="hidden lg:inline">punctuation</span>
          </Chip>
          <Chip active={settings.numbers} onClick={() => update({ numbers: !settings.numbers })} title="Numbers (Alt+N)">
            <Hash size={14} /> <span className="hidden lg:inline">numbers</span>
          </Chip>
          <Divider />
          <Chip active={settings.content === 'words'} onClick={() => update({ content: 'words' })}>
            <AlignLeft size={14} className="hidden xl:block" /> words
          </Chip>
          <Chip active={settings.content === 'sentences'} onClick={() => update({ content: 'sentences' })}>
            <Quote size={14} className="hidden xl:block" /> sentences
          </Chip>
          <Divider />
        </>
      )}

      <Chip active={mode === 'time'} onClick={() => update({ mode: 'time' })} title="Timed test (Alt+M cycles)">
        <Clock size={14} className="hidden xl:block" /> time
      </Chip>
      <Chip active={mode === 'words'} onClick={() => update({ mode: 'words' })}>
        <Type size={14} className="hidden xl:block" /> count
      </Chip>
      <Chip active={mode === 'custom'} onClick={() => update({ mode: 'custom' })}>
        <PencilLine size={14} className="hidden xl:block" /> custom
      </Chip>
      <Divider />

      {mode === 'time' &&
        DURATIONS.map((d, i) => (
          <Chip key={d} active={settings.duration === d} onClick={() => update({ duration: d })} title={`${d}s (Alt+${i + 1})`}>
            {d}
          </Chip>
        ))}
      {mode === 'words' &&
        WORD_COUNTS.map((n, i) => (
          <Chip key={n} active={settings.wordCount === n} onClick={() => update({ wordCount: n })} title={`${n} words (Alt+${i + 1})`}>
            {n}
          </Chip>
        ))}
      {mode === 'custom' && (
        <Chip active onClick={onEditCustom}>
          edit text
        </Chip>
      )}

      {mode !== 'custom' && (
        <>
          <Divider />
          {DIFFICULTIES.map((d) => (
            <Chip
              key={d.value}
              active={settings.difficulty === d.value}
              onClick={() => update({ difficulty: d.value })}
              title="Difficulty (Alt+D cycles)"
            >
              {d.label}
            </Chip>
          ))}
        </>
      )}
    </div>
  )
}

export { DURATIONS, WORD_COUNTS }
