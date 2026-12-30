import { projects, engineers } from '../data/catalog'

type CommunityPage = 'community' | 'explore' | null

export default function Community({ page, onExplore, onBack, onProfile }: {
  page: CommunityPage
  onExplore: () => void
  onBack: () => void
  onProfile: (id: string) => void
}) {
  const completed = projects.filter(project => project.category && project.id)
  return <div hidden={!page} className="mx-auto max-w-[1480px] px-4 py-8 sm:px-[5%]">
    {page === 'explore' && <button type="button" onClick={onBack} className="mb-4 min-h-11 font-bold text-forest hover:underline">← Back to Community</button>}
    <header>
      <p className="text-sm font-bold tracking-wide text-rust">{page === 'explore' ? 'COMPLETED PROJECTS' : 'CIVIME COMMUNITY'}</p>
      <h1 id={page === 'explore' ? 'explore-heading' : 'community-heading'} tabIndex={-1} className="mt-1 font-display text-[clamp(2.25rem,3.45vw,3.55rem)] leading-tight font-bold tracking-[-.03em] text-ink">
        {page === 'explore' ? 'Explore Completed Projects' : 'Community'}
      </h1>
      <p className="mt-2 max-w-2xl text-base leading-relaxed text-[#514d43]">Browse projects shared after their assigned engineer accepts the work and marks it complete, and meet CIVIME verified professionals.</p>
    </header>

    {page === 'community' && <section className="mt-7" aria-labelledby="community-engineers-heading">
      <h2 id="community-engineers-heading" className="font-display text-2xl font-bold text-forest">Verified engineers</h2>
      {engineers.length ? <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{engineers.map(person => <article key={person.id} className="rounded-xl border border-line bg-paper p-4">
        <p className="text-xs font-bold text-forest">CIVIME VERIFIED</p><h3 className="mt-1 font-display text-xl font-bold">{person.name}</h3><p className="text-sm">{person.role} · {person.location}</p>
        <p className="mt-2 text-sm text-[#514d43]">{person.detail}</p><button type="button" onClick={() => onProfile(person.id)} className="mt-3 min-h-11 font-bold text-forest hover:underline">View profile</button>
      </article>)}</div> : <p className="mt-3 rounded-xl border border-line bg-paper p-4 text-sm">Verified engineer profiles will appear after CIVIME approves a complete profile.</p>}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-2xl font-bold text-forest">Completed projects</h2><button type="button" onClick={onExplore} className="min-h-11 rounded-lg bg-forest px-4 text-sm font-bold text-white">Explore all</button></div>
    </section>}

    <section className="mt-4" aria-label="Completed CIVIME projects">
      {completed.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{completed.map(project => <article key={project.id} className="overflow-hidden rounded-xl border border-line bg-paper">
        {project.image && <img src={/^(https?:|data:|\/)/i.test(project.image) ? project.image : `/civime/${project.image}.webp`} alt="" className="aspect-[1.7] w-full object-cover" />}
        <div className="p-4"><p className="text-xs font-bold text-rust">COMPLETED PROJECT</p><h3 className="mt-1 font-display text-xl font-bold text-forest">{project.title}</h3><p className="mt-1 text-sm">{project.type} · {project.location}</p><p className="mt-2 text-sm text-[#514d43]">{project.detail}</p></div>
      </article>)}</div> : <p className="rounded-xl border border-line bg-paper p-5 text-sm">No completed projects have been published yet. A project appears here after its assigned engineer accepts it and marks it complete.</p>}
    </section>
  </div>
}
