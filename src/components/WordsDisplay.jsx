import { memo, useLayoutEffect, useRef, useState } from 'react'
import { cx } from './ui'

const Word = memo(function Word({ word, typed, status, index }) {
  const len = Math.max(word.length, typed?.length ?? 0)
  const chars = []
  for (let i = 0; i < len; i++) {
    let cls = 'ch'
    const t = typed?.[i]
    if (t !== undefined) {
      if (i >= word.length) cls += ' extra'
      else cls += t === word[i] ? ' ok' : ' bad'
    }
    chars.push(
      <span key={i} className={cls}>
        {i < word.length ? word[i] : t}
      </span>,
    )
  }
  const hasError = status === 'past' && typed !== word
  return (
    <div className={cx('word', hasError && 'has-error')} data-wi={index}>
      {chars}
    </div>
  )
})

const FONT_SIZES = { sm: 'text-[22px] sm:text-[24px]', md: 'text-[24px] sm:text-[30px]', lg: 'text-[28px] sm:text-[36px]' }

/**
 * Renders the word stream as a 3-line window. The active line stays in the
 * middle; a smooth caret is positioned from measured letter offsets.
 */
export default function WordsDisplay({ state, settings, focused, onRequestFocus, testId }) {
  const innerRef = useRef(null)
  const caretRef = useRef(null)
  const [offset, setOffset] = useState(0)
  const [caretReady, setCaretReady] = useState(false)
  const { words, typed, wordIndex, status } = state
  const currentTyped = typed[wordIndex] ?? ''

  // Render only up to a window ahead — older lines scroll away under the mask.
  const renderUntil = Math.min(words.length, wordIndex + 120)

  useLayoutEffect(() => {
    const inner = innerRef.current
    const caret = caretRef.current
    if (!inner || !caret) return
    const wordEl = inner.querySelector(`[data-wi="${Math.min(wordIndex, renderUntil - 1)}"]`)
    if (!wordEl) return
    const em = parseFloat(getComputedStyle(inner).fontSize)
    const rowStep = em * 2 // line-height 1.5em + 2 × 0.25em margin
    const firstTop = inner.firstElementChild?.offsetTop ?? 0
    const row = Math.round((wordEl.offsetTop - firstTop) / rowStep)
    const nextOffset = Math.max(0, row - 1) * rowStep
    if (nextOffset !== offset) setOffset(nextOffset)

    const letters = wordEl.children
    const pastEnd = wordIndex >= words.length
    let x
    if (pastEnd) {
      const last = letters[letters.length - 1]
      x = wordEl.offsetLeft + (last ? last.offsetLeft + last.offsetWidth : 0)
    } else if (currentTyped.length < letters.length) {
      x = wordEl.offsetLeft + letters[currentTyped.length].offsetLeft
    } else {
      const last = letters[letters.length - 1]
      x = wordEl.offsetLeft + (last ? last.offsetLeft + last.offsetWidth : 0)
    }
    const h = wordEl.offsetHeight
    const style = settings.caretStyle
    const charW = letters[0]?.offsetWidth ?? em * 0.6
    let y = wordEl.offsetTop
    let w = 2
    let height = h * 0.8
    if (style === 'block') {
      w = charW
      height = h * 0.85
      y += h * 0.075
    } else if (style === 'underline') {
      w = charW
      height = 3
      y += h * 0.9
    } else {
      x -= 1
      y += h * 0.1
    }
    caret.style.transform = `translate(${x}px, ${y}px)`
    caret.style.width = `${w}px`
    caret.style.height = `${height}px`
    setCaretReady(true)
  }, [wordIndex, currentTyped.length, words, renderUntil, settings.caretStyle, settings.fontSize, settings.fontFamily, offset])

  // Snap (no animation) on a new test.
  useLayoutEffect(() => {
    setOffset(0)
    setCaretReady(false)
  }, [testId])

  return (
    <div
      className={cx('relative select-none font-mono', FONT_SIZES[settings.fontSize] ?? FONT_SIZES.md)}
      onMouseDown={(e) => {
        e.preventDefault()
        onRequestFocus()
      }}
      onTouchStart={onRequestFocus}
    >
      <div className="words-wrap relative overflow-hidden" style={{ height: '6em' }}>
        <div
          ref={innerRef}
          className="relative -mx-[0.3em] flex flex-wrap transition-transform duration-200 ease-out"
          style={{ transform: `translateY(-${offset}px)` }}
        >
          {words.slice(0, renderUntil).map((w, i) => (
            <Word
              key={i}
              index={i}
              word={w}
              typed={i <= wordIndex ? typed[i] : undefined}
              status={i < wordIndex ? 'past' : i === wordIndex ? 'active' : 'future'}
            />
          ))}
          <div
            ref={caretRef}
            className={cx(
              'caret',
              `style-${settings.caretStyle}`,
              settings.smoothCaret && caretReady && 'smooth',
              status !== 'running' && 'idle',
              status === 'finished' && 'hidden',
              !focused && 'opacity-0',
            )}
          />
        </div>
      </div>
    </div>
  )
}
