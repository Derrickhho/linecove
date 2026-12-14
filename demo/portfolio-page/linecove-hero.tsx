"use client"

import { Fragment, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"
import { lineBoxesToPath, type LineBox } from "linecove"
import type { Act } from "../stageshow/kit/act"
import type { Rect } from "../stageshow/kit/measure"
import { Camera } from "../stageshow/kit/motion/Camera"
import { Stage } from "../stageshow/kit/stage"
import { Bar, Window } from "../stageshow/kit/window"
import "./linecove-hero.css"

// Linecove: a highlight that wraps reads as one rounded shape.
// Context: an article is open in the browser.
// 1. The reader drag-selects a passage from the start of a line; the highlight follows the I-beam.
// 2. The pointer steps aside and the camera pushes in where a long line meets a shorter one,
//    so the rounded outer corner and the curved inward step fill the frame.
// 3. Up close, a corner radius control appears; the pointer drags it rounder, down to
//    the browser's sharp default, and back, and the corners follow it live.
// 4. The camera pulls back, a click in the text clears the selection, and the loop starts over.
//
// Real strings: the address, the title, the paragraph and the control's label and value. The rest is placeholder.

const LEAD = "Text selections are usually a stack of hard rectangles."
// Broken by hand so the first line ends well past the second: that step is the close-up.
const LINES = [
  "Linecove traces the lines as one shape and rounds every",
  "corner, curving out where a line sticks out",
  "and in where it steps back, so a highlight that wraps",
  "reads as a single soft mark.",
]
const START = LEAD.length
const END = START + LINES.join("").length

const WIDTH = 1100
const HEIGHT = 460

const RADIUS = 6
const MAX_RADIUS = 16
const PADDING = 2

type S = { sel: number; zoom: boolean; panel: boolean; radius: number }

const initial: S = { sel: START, zoom: false, panel: false, radius: RADIUS }
const poster: S = { sel: END, zoom: true, panel: true, radius: 10 }

const REST = { x: 930, y: 390 }

async function script(a: Act<S>) {
  await a.wait(800)

  const s0 = a.rect("sel-start")
  const e0 = a.rect("sel-end")
  await a.move({ x: s0.x + 1, y: s0.y + s0.height / 2 })
  await a.wait(250)
  await a.drag({ x: e0.x + 1, y: e0.y + e0.height / 2 }, (at) => a.put({ sel: Math.max(START, a.caret("para", at)) }), { duration: 1700 })
  a.put({ sel: END })
  await a.wait(500)

  await a.move(REST)
  await a.wait(300)
  await a.set({ zoom: true })
  await a.wait(1500)

  // Edit the radius: rounder, then square like the browser's default, then settle
  await a.set({ panel: true })
  await a.wait(400)
  const track = a.rect("radius-track")
  const y = track.y + track.height / 2
  const xOf = (r: number) => track.x + (track.width * r) / MAX_RADIUS
  const radiusAt = (x: number) => Math.round(Math.min(MAX_RADIUS, Math.max(0, ((x - track.x) / track.width) * MAX_RADIUS)))
  const scrub = (at: { x: number }) => a.put({ radius: radiusAt(at.x) })
  await a.move({ x: xOf(RADIUS), y })
  await a.wait(150)
  await a.drag({ x: xOf(14), y }, scrub, { duration: 800 })
  await a.wait(500)
  await a.drag({ x: xOf(0), y }, scrub, { duration: 1000 })
  await a.wait(700)
  await a.drag({ x: xOf(10), y }, scrub, { duration: 700 })
  await a.wait(900)

  await a.move(REST)
  await a.set({ panel: false })
  await a.wait(300)
  await a.set({ zoom: false })
  await a.wait(1400)

  // A click in the text clears the selection: a caused reset to the opening frame
  const p = a.rect("para")
  await a.move({ x: p.x + p.width * 0.7, y: p.y + p.height - 14 })
  await a.wait(150)
  await a.click()
  a.put({ sel: START, radius: RADIUS })
  await a.move(REST)
  await a.wait(900)
}

function subscribeToSiteTheme(onChange: () => void) {
  const query = window.matchMedia("(prefers-color-scheme: dark)")
  query.addEventListener("change", onChange)
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] })
  return () => {
    query.removeEventListener("change", onChange)
    observer.disconnect()
  }
}

function siteTheme(): "light" | "dark" {
  const chosen = document.documentElement.dataset.theme
  if (chosen === "light" || chosen === "dark") return chosen
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

/** The portfolio frame: a 1100×460 slot the stage covers from the top left. */
export function LinecoveHeroFrame({ className }: { className?: string }) {
  return (
    <div className={className} style={{ aspectRatio: "1100 / 460", width: "100%" }}>
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <LinecoveHero />
      </div>
    </div>
  )
}

export function LinecoveHero() {
  const theme = useSyncExternalStore(subscribeToSiteTheme, siteTheme, () => "light")
  return (
    <div className="lc-hero">
      <Stage width={WIDTH} height={HEIGHT} initial={initial} poster={poster} script={script} theme={theme} cursor={{ at: REST }} fill className="lc-stage">
        {(s) => <Scene s={s} />}
      </Stage>
    </div>
  )
}

function Scene({ s }: { s: S }) {
  const content = useRef<HTMLDivElement>(null)
  const para = useRef<HTMLParagraphElement>(null)
  const [boxes, setBoxes] = useState<LineBox[]>([])
  const [focus, setFocus] = useState<Rect | null>(null)

  useLayoutEffect(() => {
    const p = para.current
    const root = content.current
    if (!p || !root) return
    const measure = () => {
      setBoxes(lineBoxes(p, s.sel))
      setFocus(stepOf(root, p))
    }
    measure()
    document.fonts?.ready.then(measure)
  }, [s.sel])

  return (
    <>
      <Camera focus={s.zoom ? focus : null} max={3.5} pad={24} duration={1200} feather={0}>
        <div ref={content} className="lc-content">
          <Window url="linecove.deho.design" urlShape="pill" className="lc-window">
            <div className="lc-page">
              <div className="lc-title">Linecove</div>
              <div className="lc-meta">
                <Bar w={84} h={8} tone={2} />
                <Bar w={56} h={8} tone={2} />
              </div>
              <div className="lc-text">
                <svg className="lc-highlight" aria-hidden>
                  <path d={lineBoxesToPath(boxes, { radius: s.radius })} />
                </svg>
                <p ref={para} className="lc-para" data-target="para" data-cursor="ibeam">
                  {LEAD}
                  <br />
                  <span data-target="sel-start" className="lc-anchor" />
                  {LINES.map((line, i) => (
                    <Fragment key={i}>
                      {i > 0 && <br />}
                      {line}
                    </Fragment>
                  ))}
                  <span data-target="sel-end" className="lc-anchor" />
                </p>
              </div>
              <div className="lc-lines">
                {["100%", "96%", "99%", "62%"].map((w, i) => (
                  <Bar key={i} w={w} h={8} tone={2} />
                ))}
              </div>
            </div>
          </Window>
        </div>
      </Camera>
      <div className="lc-panel" data-show={s.panel || undefined}>
        <div className="lc-panel-row">
          <span className="lc-panel-label">Corner radius</span>
          <span className="lc-panel-value">{s.radius}px</span>
        </div>
        <div className="lc-slider" data-target="radius-track">
          <div className="lc-slider-fill" style={{ width: `${(s.radius / MAX_RADIUS) * 100}%` }} />
          <div className="lc-slider-thumb" style={{ left: `${(s.radius / MAX_RADIUS) * 100}%` }} />
        </div>
      </div>
    </>
  )
}

/** The line boxes of characters START to `sel`, in the paragraph's own pixels, measured the way linecove measures a selection. */
function lineBoxes(p: HTMLElement, sel: number): LineBox[] {
  if (sel <= START) return []
  const origin = p.getBoundingClientRect()
  const k = origin.width / p.offsetWidth || 1
  const lineHeight = parseFloat(getComputedStyle(p).lineHeight)
  const boxes: LineBox[] = []
  const range = document.createRange()
  const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT)
  let offset = 0
  for (let n = walk.nextNode(); n && offset < sel; n = walk.nextNode()) {
    const length = n.textContent?.length ?? 0
    const from = Math.max(START, offset)
    const to = Math.min(sel, offset + length)
    offset += length
    if (to <= from) continue
    range.setStart(n, from - (offset - length))
    range.setEnd(n, to - (offset - length))
    for (const r of Array.from(range.getClientRects())) {
      if (r.width <= 0 || r.height <= 0) continue
      const h = Math.max(r.height / k, lineHeight)
      boxes.push({
        x: (r.left - origin.left) / k - PADDING,
        y: (r.top - origin.top) / k - (h - r.height / k) / 2,
        width: r.width / k + PADDING * 2,
        height: h,
      })
    }
  }
  return boxes
}

/** The step where the first selected line ends past the second, in the camera's unzoomed pixels. */
function stepOf(root: HTMLElement, p: HTMLElement): Rect | null {
  const [first, second] = lineBoxes(p, END)
  if (!first || !second) return null
  const outer = root.getBoundingClientRect()
  const inner = p.getBoundingClientRect()
  const k = outer.width / root.offsetWidth || 1
  const ox = (inner.left - outer.left) / k
  const oy = (inner.top - outer.top) / k
  const left = second.x + second.width - 48
  const right = first.x + first.width + 16
  return { x: ox + left, y: oy + first.y - 8, width: right - left, height: second.y + second.height - first.y + 16 }
}
