import { useMemo, useState } from 'react'

export type Engineer = {
  id: string
  name: string
  role: string
  location: string
  detail: string
  skills: string[]
  image?: string
  verified: boolean
}

type Handler = (engineer: Engineer) => void

const surface = 'rounded-[9px] border border-[#ded4c1] bg-[#fbf8ef]/80 shadow-[0_1px_3px_#36200b14]'
const solid = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md bg-forest px-3 text-center text-sm font-bold text-white'
const outline = 'inline-flex min-h-11 items-center justify-center rounded-md border border-[#d6ccb9] px-3 text-center text-sm font-bold text-forest hover:bg-[#ece8da]'

function Portrait({ person, className = 'size-16' }: { person: Engineer; className?: string }) {
  return person.image
    ? <img src={person.image} alt="" className={`${className} shrink-0 rounded-full object-cover`} />
    : <span aria-hidden="true" className={`${className} grid shrink-0 place-items-center rounded-full bg-[#e0e6d8] font-bold text-forest`}>{person.name.split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase()}</span>
}

export function EngineerProfile({ person, onContact }: { person: Engineer; onContact: Handler }) {
  return <>
    <div className="flex items-center gap-3">
      <Portrait person={person} className="size-16" />
      <div><p className="font-bold">{person.role}</p><p className="text-sm">{person.location}</p><p className="mt-1 text-xs font-bold text-forest">Verified engineer</p></div>
    </div>
    <p className="text-sm leading-relaxed">{person.detail}</p>
    {person.skills.length > 0 && <div className="flex flex-wrap gap-1.5">{person.skills.map(skill => <span key={skill} className="rounded-full border border-line px-2 py-0.5 text-sm">{skill}</span>)}</div>}
    <button type="button" className={`${solid} justify-self-start`} onClick={() => onContact(person)}>Contact Engineer</button>
  </>
}

export default function EngineerDirectory({ active, engineers, onProfile, onContact }: { active: boolean; engineers: Engineer[]; onProfile: Handler; onContact: Handler }) {
  const [query, setQuery] = useState('')
  const matches = useMemo(() => {
    const term = query.trim().toLowerCase()
    return engineers.filter(person => !term || `${person.name} ${person.role} ${person.location} ${person.detail} ${person.skills.join(' ')}`.toLowerCase().includes(term))
  }, [engineers, query])

  return <div hidden={!active}>
    <div className="mx-auto max-w-[1720px] px-4 pt-8 pb-9 sm:px-[3.5%]">
      <header className="sm:px-5">
        <p className="flex items-center gap-2 text-sm font-bold text-rust before:h-px before:w-5 before:bg-current">VERIFIED ENGINEER DIRECTORY</p>
        <h1 id="directory-heading" tabIndex={-1} className="mt-1 font-display text-[clamp(2rem,2.8vw,3.2rem)] leading-[1.12] font-bold tracking-[-.03em] text-forest">Find the Right Expert for Your Project.</h1>
        <p className="mt-2 text-base leading-snug">Only complete profiles approved by CIVIME appear here.</p>
      </header>
      <label className={`${surface} mt-5 flex min-h-12 max-w-2xl items-center gap-2 px-3`}>
        <span className="sr-only">Search verified engineers</span>
        <input aria-label="Search verified engineers by name, role, location, or expertise" type="search" placeholder="Search engineer name or expertise…" value={query} onChange={event => setQuery(event.target.value)} className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none" />
      </label>
      <p role="status" className="mt-3 text-sm text-[#514d43]">{matches.length} verified {matches.length === 1 ? 'engineer' : 'engineers'}</p>
      {matches.length ? <div className="mt-4 grid gap-3 lg:grid-cols-2">{matches.map(person => <article key={person.id} className={`${surface} flex min-w-0 flex-wrap items-start gap-3 p-4`}>
        <Portrait person={person} />
        <div className="min-w-0 flex-1 basis-48">
          <span className="rounded-full border border-[#c1d0be] bg-[#eaf2e5] px-2 py-0.5 text-xs font-bold text-forest">Verified</span>
          <h2 className="mt-1 font-display text-lg font-bold">{person.name}</h2>
          <p className="text-sm font-semibold">{person.role} · {person.location}</p>
          <p className="mt-2 text-sm leading-relaxed">{person.detail}</p>
          <div className="mt-2 flex flex-wrap gap-1">{person.skills.map(skill => <span key={skill} className="rounded-full border border-line bg-white px-2 py-0.5 text-xs">{skill}</span>)}</div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={outline} onClick={() => onProfile(person)}>View Profile</button>
            <button type="button" className={solid} onClick={() => onContact(person)}>Contact Engineer</button>
          </div>
        </div>
      </article>)}</div> : <div className={`${surface} mt-4 p-5 text-sm`}><p>{query ? 'No verified engineers match that search.' : 'No verified engineer profiles are available yet. New profiles appear after they are complete and approved by CIVIME.'}</p></div>}
    </div>
  </div>
}
