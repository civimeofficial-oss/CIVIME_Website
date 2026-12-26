import { useRef, useState } from "react";
import { Link } from "react-router";
import { Blueprint, Icon } from "../components/Artwork";
import { shell } from "../styles/classes";
const testimonials = [
  {
    number: '01', perspective: 'Customer', initials: 'SA', name: 'Swapnpurti Associates', role: 'Customer / Project Client',
    excerpt: 'CIVIME brings project requirements and professional expertise together in one place, making it easier to explore suitable options and get started.',
    quote: 'Finding the right professional for a project can be challenging. CIVIME brings project requirements and professional expertise together in one place, making it easier to explore suitable options and get started.',
  },
  {
    number: '02', perspective: 'Engineer', initials: 'SR', name: 'Saurabh Rajguru', role: 'Engineer / Engineering Professional',
    excerpt: 'Clear communication and better project information can make the entire process smoother.',
    quote: 'CIVIME offers a useful way for engineering professionals to connect with clients and understand their project requirements. Clear communication and better project information can make the entire process smoother.',
  },
]

export function Testimonials() {
  const [active, setActive] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const [photoFailed, setPhotoFailed] = useState(false)
  const tabs = useRef<HTMLButtonElement[]>([])
  function select(next: number) {
    if (active === next) return
    setActive(next)
    setExpanded(false)
  }

  return <section id="testimonials" aria-labelledby="testimonials-title" className={`${shell} relative isolate mt-10 grid items-center gap-6 overflow-hidden rounded-[28px] border border-[#e0d2be] bg-[#fcf9f2] bg-[radial-gradient(ellipse_at_0%_100%,#e9e9db,transparent_62%)] p-4 sm:gap-8 sm:p-7 md:grid-cols-[minmax(0,.77fr)_minmax(0,1.23fr)] lg:gap-10 lg:p-9`}>
    <Blueprint className="pointer-events-none absolute bottom-0 -left-4 -z-10 w-80 max-w-[42%] text-[#b0a48c]/25" />
    <header className="min-w-0">
      <p className="inline-flex min-h-7 items-center gap-2 rounded-full border border-[#d9c5ab] bg-[#fffcf6] px-3 text-sm font-semibold text-[#6f442a]"><span aria-hidden="true" className="size-2 rounded-full bg-[#b95522]" /> Testimonials</p>
      <h2 id="testimonials-title" className="mt-3 font-editorial text-[clamp(2rem,3.9vw,3.7rem)] leading-[1.02] tracking-tight text-forest">Two sides of <em className="block text-[#8e461f]">a better build.</em></h2>
      <p id="testimonials-disclaimer" className="mt-3 max-w-[34ch] text-sm leading-relaxed text-[#484e44]">Illustrative feedback from a customer and an engineer. Final wording pending approval.</p>
      <Link to="/contact#write-an-inquiry" className="group mt-2 inline-flex min-h-11 items-center gap-2 rounded-full text-sm font-bold text-forest hover:underline">Preview the feedback form <Icon name="arrow" size={16} className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1" /></Link>
    </header>
    <div className="min-w-0 rounded-[23px] border border-[#d5c5ad] bg-[#fffdf8] p-2.5 shadow-[0_14px_34px_-24px_#203b3070] sm:p-3">
      <div role="tablist" aria-label="Testimonial perspectives" className="relative mb-2.5 grid grid-cols-2 gap-1 rounded-full border border-[#e6ddcf] bg-[#f3efe6] p-1" onKeyDown={event => {
        const last = testimonials.length - 1
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? last : event.key === 'ArrowRight' ? (active + 1) % testimonials.length : event.key === 'ArrowLeft' ? (active + last) % testimonials.length : null
        if (next === null) return
        event.preventDefault()
        select(next)
        tabs.current[next]?.focus()
      }}>
        <span aria-hidden="true" className={`pointer-events-none absolute inset-y-1 left-1 w-[calc(50%_-_0.375rem)] rounded-full bg-forest shadow-sm motion-safe:transition-transform motion-safe:duration-300 ${active ? 'translate-x-[calc(100%_+_0.25rem)]' : 'translate-x-0'}`} />
        {testimonials.map((review, index) => <button key={review.number} ref={element => { if (element) tabs.current[index] = element }} type="button" role="tab" id={`review-tab-${review.number}`} aria-controls={`review-panel-${review.number}`} aria-selected={index === active} tabIndex={index === active ? 0 : -1} onClick={() => select(index)} className={`relative flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-bold ${index === active ? 'text-white' : 'text-[#465447] hover:bg-white/55'} focus-visible:z-10 focus-visible:outline-[#8e461f]`}>
          <Icon name={index === 0 ? 'people' : 'helmet'} size={17} />{review.perspective}
        </button>)}
      </div>
      <div className="grid overflow-hidden rounded-[16px] bg-[#203b30] bg-[linear-gradient(135deg,#294a3b,#163126)] text-[#fcfaf4] lg:grid-cols-[minmax(0,1fr)_minmax(9rem,.45fr)]">
        {testimonials.map((review, index) => <div key={review.number} role="tabpanel" id={`review-panel-${review.number}`} aria-labelledby={`review-tab-${review.number}`} aria-describedby="testimonials-disclaimer" hidden={index !== active} className="min-w-0">
          {index === active && <figure className="flex flex-col p-3.5 motion-safe:transition-[opacity,translate] motion-safe:duration-350 motion-safe:starting:translate-y-2 motion-safe:starting:opacity-0 sm:p-4 lg:p-5">
            <div className="flex items-center justify-between gap-2 text-[#f7d7b8]">
              <svg viewBox="0 0 36 26" fill="currentColor" aria-hidden="true" className="h-5 w-7"><path d="M14 2C6 5 2 11 2 17a6 6 0 1 0 12-1c0-3-2-5-5-5 1-3 3-6 6-8Zm18 0c-8 3-12 9-12 15a6 6 0 1 0 12-1c0-3-2-5-5-5 1-3 3-6 6-8Z" /></svg>
              <span className="rounded-full border border-[#ba9b78] px-2.5 py-0.5 text-xs font-semibold tracking-wider tabular-nums">{review.number} / 02</span>
            </div>
            <blockquote id={`review-quote-${review.number}`} className="mt-2 min-h-[3lh] text-sm leading-relaxed sm:text-base"><p>{expanded ? review.quote : review.excerpt}</p></blockquote>
            <figcaption className="mt-3 flex items-center gap-2.5 border-t border-[#ffffff36] pt-2.5">
              <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e9cba9] text-sm font-extrabold text-[#263e31]">{review.initials}</span>
              <div className="min-w-0"><p className="text-sm leading-snug font-bold">{review.name}</p><p className="text-sm leading-snug text-[#e3d9c9]">{review.role}</p></div>
            </figcaption>
            <button type="button" aria-expanded={expanded} aria-controls={`review-quote-${review.number}`} className="mt-1 min-h-11 self-start rounded-sm text-sm font-semibold text-[#ffddb8] underline-offset-4 hover:underline focus-visible:outline-[#ffddb8]" onClick={() => setExpanded(value => !value)}>{expanded ? 'Show less' : 'Read full quote'}</button>
          </figure>}
        </div>)}
        <div className="relative hidden min-w-0 overflow-hidden border-l border-[#ffffff36] bg-[#e9dac7] lg:block">
          {photoFailed
            ? <div className="absolute inset-0 grid place-content-center justify-items-center gap-2 p-3 text-center text-sm font-medium text-forest"><Icon name="building" size={26} />Photo unavailable</div>
            : <img src="/images/testimonials-feedback.jpg" alt="Hands typing on a laptop" width={6016} height={4016} loading="lazy" decoding="async" onError={() => setPhotoFailed(true)} className="absolute inset-0 h-full w-full object-cover object-[53%_50%]" />}
        </div>
      </div>
    </div>
  </section>
}
