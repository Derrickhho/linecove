import { createRoot } from "react-dom/client"
import { flushSync } from "react-dom"
import { LinecoveHeroFrame } from "./portfolio-page/linecove-hero"

export function mountLinecoveHero() {
  const slot = document.querySelector("#linecove-hero")
  if (!slot) return
  // Commit before the page's entrance pass measures this slot.
  flushSync(() => {
    createRoot(slot).render(<LinecoveHeroFrame />)
  })
}
