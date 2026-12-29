import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { projects, type Project } from "../data/catalog";
import { Icon, Photo } from "../components/Artwork";
import { useProjectSaves } from "../components/ProjectSaves";
import { shell, button, surface, primaryButton } from "../styles/classes";
import { SectionHeader } from "../components/Headings";

const card = surface;
const featuredProjectSummaries: Partial<Record<string, string>> = {
  'courtyard-villa': 'A terraced family home with a shaded courtyard and daylight throughout.',
  'harbour-workspace': 'A compact office building with flexible floor plans and an active street frontage.',
  'timber-stone-interior': 'A warm interior with a sculptural stair, natural materials, and built-in storage.',
  'east-connector': 'An elevated road segment planned to maintain local traffic during construction.',
  'garden-home-renovation': 'A family home renovation exploring space for multiple generations.',
  'neighbourhood-studios': 'A small workplace conversion with shared meeting rooms and flexible studios.',
  'compact-apartment': 'An apartment refresh that improves the entry and storage without blocking daylight.',
}

function FeaturedProjectCard({ project, saved, onToggleSave, active }: { project: Project; saved: boolean; onToggleSave: () => void; active: boolean }) {
  const detailPath = `/projects/${project.id}`
  return <article className="group relative flex min-w-0 snap-start flex-col overflow-hidden rounded-[22px] border border-bronze/35 bg-linear-to-b from-[#fffdf8] to-linen shadow-[0_3px_9px_#203b300d] transition-[border-color,box-shadow,translate] duration-300 focus-within:border-bronze hover:border-bronze hover:shadow-[0_8px_14px_#203b301f] motion-safe:hover:-translate-y-1">
    <Link to={detailPath} tabIndex={-1} aria-hidden="true" className="relative block aspect-[2.05] shrink-0 cursor-inherit overflow-hidden bg-[#ead8c7] after:pointer-events-none after:absolute after:inset-0 after:bg-linear-to-t after:from-forest/30 after:via-transparent after:to-forest/10">
      <Photo name={project.image} alt="" className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover:scale-[1.035]" />
    </Link>
    <span className="pointer-events-none absolute top-3 left-3 rounded-full border border-white/70 bg-linen/85 px-3 py-1.5 text-xs font-bold tracking-wide text-forest shadow-sm backdrop-blur-md">{project.category}</span>
    <button type="button" aria-label={`Save ${project.title}`} aria-pressed={saved} onClick={onToggleSave} disabled={!active} className="absolute top-2 right-2 grid size-11 place-items-center rounded-full border border-white/75 bg-linen/85 text-forest shadow-sm backdrop-blur-md transition-colors hover:bg-[#ffead8] aria-pressed:border-copper aria-pressed:bg-copper aria-pressed:text-white aria-pressed:hover:bg-[#763214] focus-visible:outline-white">
      <Icon name="heart" size={19} className={saved ? 'fill-current' : ''} />
    </button>
    <div className="relative flex flex-1 flex-col px-4 pt-5 pb-4 xl:px-5">
      <span className="pointer-events-none absolute bottom-[calc(100%+.65rem)] left-3 inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-forest/90 px-2.5 py-1 text-sm font-medium text-white shadow-sm backdrop-blur-md"><Icon name="pin" size={14} />{project.location}</span>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-snug font-medium text-[#455360]"><span className="font-bold text-[#913b11]">Illustrative sample</span><span aria-hidden="true" className="size-1 shrink-0 rounded-full bg-[#bc7854]" />{project.type}</p>
      <h3 className="mt-2 font-editorial text-[clamp(1.45rem,2.25vw,1.95rem)] leading-tight tracking-tight text-forest">{project.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-[#52554d]">{featuredProjectSummaries[project.id] ?? project.detail}</p>
      <div className="mt-4 mb-4 flex-1 border-t border-rule pt-3.5">
        <h4 className="text-sm font-extrabold text-[#913b11]">Project Scope</h4>
        <p className="mt-1 text-sm leading-snug text-[#374451]">{project.meta}</p>
        <div className="mt-3 border-t border-[#e7d3c3] pt-3">
          <h4 className="text-sm font-extrabold text-[#913b11]">Key Requirements</h4>
          <ul className="mt-1.5 list-outside list-disc space-y-1 pl-4 text-sm leading-snug text-[#374451] marker:text-[#a63b0d]">
            {project.requirements.map(requirement => <li key={requirement}>{requirement}</li>)}
          </ul>
        </div>
      </div>
      <Link to={detailPath} tabIndex={active ? undefined : -1} className="group/details flex min-h-11 items-center justify-between gap-2 rounded-full border border-[#e4cdbb] bg-[#fffbf6] px-3.5 text-sm font-bold text-[#913b11] transition-colors hover:border-[#c99775] hover:bg-[#fff0e2]">
        <span>View Details<span className="sr-only"> for {project.title}</span></span><Icon name="arrow" size={17} className="motion-safe:transition-transform motion-safe:group-hover/details:translate-x-0.5" />
      </Link>
    </div>
  </article>
}
const homeProjectOrder = [projects[0], projects[1], projects[3], projects[2], ...projects.slice(4)]

function FeaturedProjectCarousel({ items, favorites, onToggleSave }: { items: Project[]; favorites: string[]; onToggleSave: (id: string) => void }) {
  const region = useRef<HTMLDivElement>(null)
  const swipeStart = useRef<{ x: number; y: number } | null>(null)
  const [selected, setSelected] = useState(() => Math.max(0, items.findIndex(project => project.id === 'harbour-workspace')))
  const [paused, setPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [inView, setInView] = useState(false)
  const [pageVisible, setPageVisible] = useState(true)
  const [reducedMotion, setReducedMotion] = useState(false)
  const count = items.length
  const active = Math.min(selected, count - 1)
  const playing = count > 1 && !paused && !hovered && !focused && inView && pageVisible && !reducedMotion

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncMotion = () => setReducedMotion(media.matches)
    const syncVisibility = () => setPageVisible(!document.hidden)
    syncMotion()
    syncVisibility()
    media.addEventListener('change', syncMotion)
    document.addEventListener('visibilitychange', syncVisibility)
    const observer = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.3), { threshold: 0.3 })
    if (region.current) observer.observe(region.current)
    return () => {
      observer.disconnect()
      media.removeEventListener('change', syncMotion)
      document.removeEventListener('visibilitychange', syncVisibility)
    }
  }, [])

  useEffect(() => {
    if (selected >= count) setSelected(count - 1)
  }, [count, selected])

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => setSelected((active + 1) % count), 3000)
    return () => window.clearTimeout(timer)
  }, [active, count, playing])

  function step(direction: number) {
    setSelected(current => (Math.min(current, count - 1) + direction + count) % count)
  }

  const arrow = 'absolute z-40 grid size-11 place-items-center rounded-full text-forest transition-colors hover:bg-forest/10 sm:top-1/2 sm:-translate-y-1/2'
  return <div
    ref={region}
    role="group"
    aria-roledescription="carousel"
    aria-label="Illustrative project briefs"
    className="relative isolate mx-auto max-w-[64rem]"
    onMouseEnter={() => setHovered(true)}
    onMouseLeave={() => setHovered(false)}
    onFocus={() => setFocused(true)}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}
    onKeyDown={event => {
      if (count < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
      if ((event.target as Element).closest('article')) return
      event.preventDefault()
      step(event.key === 'ArrowLeft' ? -1 : 1)
    }}
  >
    {count > 1 && <>
      <button type="button" className={`${arrow} bottom-0 left-0 sm:bottom-auto sm:left-2`} aria-label="Previous project" aria-controls="featured-project-list" onClick={() => step(-1)}><Icon name="left" size={32} /></button>
      <button type="button" className={`${arrow} right-0 bottom-0 sm:right-2 sm:bottom-auto`} aria-label="Next project" aria-controls="featured-project-list" onClick={() => step(1)}><Icon name="right" size={32} /></button>
    </>}
    <div
      id="featured-project-list"
      className="grid touch-pan-y justify-items-center overflow-x-clip px-4 pt-3 pb-5 sm:px-14 sm:pt-6"
      onPointerDown={event => { if (event.pointerType === 'touch' && !(event.target as Element).closest('button, a')) swipeStart.current = { x: event.clientX, y: event.clientY } }}
      onPointerCancel={() => { swipeStart.current = null }}
      onPointerUp={event => {
        const start = swipeStart.current
        swipeStart.current = null
        if (!start || count < 2) return
        const dx = event.clientX - start.x
        if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(event.clientY - start.y)) step(dx < 0 ? 1 : -1)
      }}
    >
      {items.map((project, index) => {
        const offset = (index - active + count) % count
        const front = offset === 0
        const left = count > 2 && offset === count - 1
        const right = offset === 1
        return <div
          key={project.id}
          role="group"
          aria-roledescription="slide"
          aria-label={`${index + 1} of ${count}: ${project.title}`}
          aria-hidden={!front || undefined}
          
          className={`col-start-1 row-start-1 grid w-full max-w-[21rem] min-w-0 origin-bottom motion-safe:transition-[translate,rotate,scale,opacity] motion-safe:duration-600 motion-safe:ease-[cubic-bezier(.22,1,.36,1)] ${
            front ? 'z-30 translate-x-0 rotate-0 scale-100 opacity-100'
              : left ? 'pointer-events-none z-10 -translate-x-[42%] -rotate-5 scale-[.74] opacity-90 sm:-translate-x-[54%] lg:-translate-x-[66%]'
              : right ? 'pointer-events-none z-10 translate-x-[42%] rotate-5 scale-[.74] opacity-90 sm:translate-x-[54%] lg:translate-x-[66%]'
              : 'pointer-events-none z-0 translate-x-0 scale-[.62] opacity-0'
          }`}
        >
          <FeaturedProjectCard project={project} saved={favorites.includes(project.id)} active={front} onToggleSave={() => onToggleSave(project.id)} />
        </div>
      })}
    </div>
    {count > 1 && <div className="flex min-h-11 flex-wrap items-center justify-center gap-x-3 px-12">
      <span className="text-sm font-semibold text-forest tabular-nums" aria-live={playing ? 'off' : 'polite'}>{active + 1} of {count}</span>
      {!reducedMotion && <button type="button" aria-controls="featured-project-list" className="min-h-11 rounded-full px-3 text-sm font-semibold text-forest hover:bg-forest/10" onClick={() => setPaused(value => !value)}>{paused ? 'Resume autoplay' : 'Pause autoplay'}</button>}
    </div>}
  </div>
}

export function FeaturedProjects() {
  const { favorites, toggle } = useProjectSaves()
  const [savedOnly, setSavedOnly] = useState(false)
  const savedFilter = useRef<HTMLButtonElement>(null)
  const displayProjects = savedOnly ? homeProjectOrder.filter(p => favorites.includes(p.id)) : homeProjectOrder
  function toggleFavorite(id: string) {
    if (savedOnly && favorites.includes(id)) savedFilter.current?.focus()
    toggle(id)
  }
  return <section id="projects" aria-labelledby="featured-projects-title" className={`${shell} -mt-8 border-t border-rule pt-15 sm:-mt-12 sm:pt-21`}>
          <SectionHeader
            eyebrow="Featured Projects · Illustrative Listings"
            title="Projects That Inspire"
            titleId="featured-projects-title"
            extra={
              <div className="flex flex-wrap items-center gap-2">
                <button
                  ref={savedFilter}
                  type="button"
                  aria-pressed={savedOnly}
                  aria-controls="featured-project-list"
                  onClick={() => setSavedOnly(!savedOnly)}
                  className={`${button} border border-[#dec5b3] bg-[#fffbf6] text-[#913b11] hover:bg-[#fff0e2] aria-pressed:border-[#a63b0d] aria-pressed:bg-[#ffe6d2]`}
                >
                  <Icon name="heart" size={16} />
                  Saved ({favorites.length})
                </button>

                <Link to="/projects" className={primaryButton}>
                  View All Projects <Icon name="arrow" size={16} />
                </Link>
              </div>
            }
          />
    <p className="mb-4 text-sm leading-relaxed text-[#53483e]">These sample briefs are not active customer listings.</p>
    <p className="sr-only" role="status">{favorites.length} {favorites.length === 1 ? 'project' : 'projects'} saved while on Home.</p>
    {displayProjects.length > 0
      ? <FeaturedProjectCarousel key={savedOnly ? 'saved' : 'all'} items={displayProjects} favorites={favorites} onToggleSave={toggleFavorite} />
      : <p id="featured-project-list" className={`${card} p-5`}>No saved projects yet. Turn off the Saved filter and select a heart on a featured project to save it while you’re on Home.</p>}
  </section>
}
