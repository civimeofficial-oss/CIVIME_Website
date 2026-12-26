import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { categories, cities, engineers, projects, specialties, type Engineer } from "../data/catalog";
import { Icon, Photo, type IconName } from "../components/Artwork";
import { shell, surface, primaryButton } from "../styles/classes";
const catalogFigures = [
  { icon: 'folder', value: projects.length, label: 'Illustrative Projects' },
  { icon: 'building', value: categories.length, label: 'Project Categories' },
  { icon: 'people', value: specialties.length, label: 'Specializations' },
  { icon: 'pin', value: cities.length, label: 'Example Locations' },
] satisfies { icon: IconName; value: number; label: string }[]
const featuredEngineers = engineers.slice(0, 4)
const featuredIntroductions: Record<string, string> = {
  'structural-engineer': 'Turns residential concepts into coordinated structural drawings.',
  architect: 'Shapes early design through room layouts and site planning.',
  'civil-engineer': 'Plans site preparation, quantities and drainage for construction.',
  'site-supervisor': 'Coordinates site work and keeps progress and inspection records.',
}
const featuredPortraitPosition: Record<string, string> = {
  'structural-engineer': 'object-[50%_23%]',
  architect: 'object-[48%_24%]',
  'civil-engineer': 'object-[50%_19%]',
  'site-supervisor': 'object-[49%_23%]',
}
function EngineerProfileCard({ engineer, duplicate }: { engineer: Engineer; duplicate: boolean }) {
  return <article className="group relative isolate flex min-w-0 flex-col overflow-hidden rounded-[16px] border border-[#d8c7aa] bg-[#faf8f2] shadow-[0_5px_15px_-9px_#203b3040] transition-[border-color,box-shadow] duration-300 hover:border-bronze hover:shadow-[0_9px_19px_-10px_#203b3059] focus-within:border-[#a58a6e]">
    <div className="relative isolate h-32 shrink-0 overflow-hidden border-b border-[#d8c7aa] bg-[#f5f1e8] sm:h-36 xl:h-40">
      {engineer.image
        ? <Photo name={engineer.image} alt="Illustrative portrait, not a verified professional" className={`h-full w-full object-cover saturate-[.92] ${featuredPortraitPosition[engineer.id] ?? 'object-[50%_23%]'} motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.025]`} />
        : <div className="grid h-full place-items-center text-sm font-medium text-[#414640]">Portrait unavailable</div>}
      <span className="absolute bottom-2.5 left-2.5 rounded-full bg-[#faf8f2]/90 px-2 py-0.5 text-xs leading-[1.3] font-semibold tracking-[.025em] text-forest uppercase backdrop-blur-sm">Illustrative Profile</span>
    </div>
    <div className="flex flex-1 flex-col px-3.5 py-3 sm:px-4">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 leading-snug">
        <p className="text-sm font-semibold tracking-[.055em] text-[#754827] uppercase">{engineer.role}</p>
        <p className="inline-flex items-center gap-1 text-sm font-medium text-[#414640]"><Icon name="pin" className="text-bronze" size={15} />{engineer.location}</p>
      </div>
      <h3 className="mt-1 font-editorial text-[1.55rem] leading-none tracking-tight text-forest">{engineer.name}</h3>
      <p className="mt-1.5 text-sm leading-[1.4] text-[#414640]">{featuredIntroductions[engineer.id] ?? engineer.detail}</p>
      <ul aria-label="Example expertise" className="mt-2 mb-2.5 flex flex-1 flex-wrap content-start gap-1 border-t border-bronze/35 pt-1.5">
        {engineer.skills.slice(0, 3).map(skill => <li key={skill} className="rounded-full border border-[#d8c7aa]/75 bg-white/45 px-2 py-0.5 text-xs leading-snug font-semibold text-[#414640]">{skill}</li>)}
      </ul>
      <Link to={`/engineers/${engineer.id}`} tabIndex={duplicate ? -1 : undefined} aria-label={`View profile: ${engineer.name}`} className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-full border border-[#c3ba9e] bg-[#eef0e8] px-3.5 text-sm font-bold text-forest shadow-[inset_0_1px_0_white] transition-colors after:absolute after:inset-0 after:z-10 group-hover:border-forest group-hover:bg-forest group-hover:text-white focus-visible:bg-forest focus-visible:text-white">
        View Profile <Icon name="arrow" size={16} className="motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:translate-x-0.5" />
      </Link>
    </div>
  </article>
}

function EngineerSlideshow() {
  const viewport = useRef<HTMLDivElement>(null)
  const sequence = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [inView, setInView] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const element = viewport.current
    if (!element) return
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReducedMotion(preference.matches)
    sync()
    preference.addEventListener('change', sync)
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting))
    observer.observe(element)
    return () => {
      observer.disconnect()
      preference.removeEventListener('change', sync)
    }
  }, [])

  useEffect(() => {
    const element = viewport.current
    const firstSequence = sequence.current
    if (!element || !firstSequence || paused || hovered || focused || !inView || reducedMotion) return
    let frame = 0
    let lastTime: number | undefined
    let remaining = 0
    let loopHeight = firstSequence.offsetHeight
    const resize = new ResizeObserver(() => { loopHeight = firstSequence.offsetHeight })
    resize.observe(firstSequence)
    const advance = (time: number) => {
      if (loopHeight > 0 && lastTime !== undefined) {
        remaining += Math.min(40, time - lastTime) * 0.034
        const pixels = Math.floor(remaining)
        if (pixels) {
          element.scrollTop = (element.scrollTop + pixels) % loopHeight
          remaining -= pixels
        }
      }
      lastTime = time
      frame = requestAnimationFrame(advance)
    }
    frame = requestAnimationFrame(advance)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
    }
  }, [paused, hovered, focused, inView, reducedMotion])

  const cards = (duplicate: boolean) => featuredEngineers.map(engineer => <EngineerProfileCard key={engineer.id} engineer={engineer} duplicate={duplicate} />)

  return <div className="mx-auto w-full max-w-[29rem] min-w-0 overflow-hidden rounded-[24px] border border-rule bg-[#e9e2d7] p-3.5 shadow-paper sm:p-4 lg:p-5">
    <div id="featured-engineer-list" ref={viewport} tabIndex={0} role="region" aria-label="Sample engineer profiles" className="h-[35rem] overflow-y-auto rounded-[16px] [overflow-anchor:none] [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white sm:h-[38rem] lg:h-[42rem]"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}
      onWheel={() => setPaused(true)} onTouchStart={() => setPaused(true)}>
      <div ref={sequence} className="grid auto-rows-fr gap-3 pb-3 sm:gap-4 sm:pb-4">{cards(false)}</div>
      {!reducedMotion && <div aria-hidden="true" className="grid auto-rows-fr gap-3 pb-3 sm:gap-4 sm:pb-4">{cards(true)}</div>}
    </div>
    {!reducedMotion && <button type="button" aria-controls="featured-engineer-list" onClick={() => setPaused(value => !value)} className="mx-auto mt-2 flex min-h-11 items-center gap-2 rounded-full border border-[#d8c7aa] bg-linen px-4 text-sm font-bold text-forest hover:bg-white focus-visible:outline-white">
      {paused ? 'Resume slideshow' : 'Pause slideshow'}
    </button>}
  </div>
}

export function OurEngineers() {
  return <section id="engineers" aria-labelledby="featured-engineers-title" className={`${shell} mt-10 grid items-center gap-7 rounded-[22px] border border-rule bg-linen px-4 py-6 shadow-paper sm:mt-16 sm:px-7 sm:py-8 md:grid-cols-[minmax(0,1.45fr)_minmax(16rem,1fr)] md:gap-8 lg:px-9 lg:py-10 xl:gap-10`}>
    <div className="min-w-0 text-center">
      <h2 id="featured-engineers-title" className="font-editorial text-[clamp(2.3rem,4.6vw,4.65rem)] leading-[1.06] tracking-[-.045em] text-forest">Meet the People Behind <span className="mt-2 block text-copper sm:mt-4">Great Spaces</span></h2>
      <p className="mx-auto mt-6 max-w-[44ch] text-sm leading-relaxed text-[#52554d]">These profiles illustrate engineering roles.<br className="hidden lg:block" /> They do not represent verified professionals available for hire.</p>
      <Link className={`${primaryButton} mt-5`} to="/engineers">View All Engineers</Link>
      <dl aria-label="Preview catalog counts" className="mx-auto mt-7 grid max-w-[44rem] grid-cols-2 overflow-hidden rounded-[16px] border border-[#e3dacd] bg-[#faf8f2] text-left xl:mt-10 xl:grid-cols-4">
        {catalogFigures.map(({ icon, label, value }, index) => <div key={label} className={`flex min-w-0 items-center gap-2 px-2.5 py-3 sm:px-3 ${index % 2 ? 'border-l border-[#e3dacd]' : ''} ${index >= 2 ? 'border-t border-[#e3dacd] xl:border-t-0' : ''} ${index === 2 ? 'xl:border-l' : ''}`}>
          <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-[#ecd3bd] bg-[#ffead8] text-[#9c3c13] sm:size-8"><Icon name={icon} size={15} /></span>
          <div className="flex min-w-0 flex-col"><dt className="text-sm leading-tight text-[#3b473e]">{label}</dt><dd className="order-first font-editorial text-[1.8rem] leading-none text-forest tabular-nums">{value}</dd></div>
        </div>)}
      </dl>
    </div>
    <EngineerSlideshow />
  </section>
}
