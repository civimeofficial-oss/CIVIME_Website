import { useState } from "react";
import { Link } from "react-router";
import { Blueprint } from "../components/Artwork";
import { shell } from "../styles/classes";

function BrandMark() {
  return (
    <Link
      to="/"
      aria-label="CIVIME home"
      className="inline-flex min-h-11 shrink-0 items-center gap-2 font-extrabold tracking-[-.04em] text-white"
    >
      <svg aria-hidden="true" viewBox="0 0 40 40" fill="none" className="size-8 shrink-0 sm:size-9">
        <path
          d="M33 7a17 17 0 1 0 .2 26l-5-5a10 10 0 1 1-.1-15M10 22a10 10 0 0 0 18 6"
          stroke="#e87c29"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <circle cx="20" cy="20" r="5.5" fill="#e87c29" />
      </svg>
      <span className="text-[20px] leading-none sm:text-[22px]">CIVIME</span>
    </Link>
  );
}

const aboutHighlights = [
  {
    icon: "/images/about-icons/connect-experts.png",
    title: "Connect with Experts",
    body: "Find trusted civil engineers and interior designers.",
    href: "/engineers",
  },
  {
    icon: "/images/about-icons/discover-opportunities.png",
    title: "Discover Opportunities",
    body: "Connect with clients and grow your business.",
    href: "/register?role=engineer",
  },
  {
    icon: "/images/about-icons/track-project.png",
    title: "Track Every Project",
    body: "Monitor project progress with transparency.",
    href: "/projects",
  },
  {
    icon: "/images/about-icons/build-ai.png",
    title: "Build Smarter with AI",
    body: "Turn your dream home ideas into reality.",
    href: "/contact#write-an-inquiry",
  },
] as const;

export function AboutCivime() {
  const [photoFailed, setPhotoFailed] = useState(false);

  return (
    <section
      id="about-civime"
      aria-labelledby="about-civime-title"
      className={`${shell} relative isolate mt-10 flex flex-col overflow-hidden rounded-[26px] border border-[#e5dfd6] bg-white shadow-[0_20px_50px_-28px_rgba(25,22,18,0.28)] sm:mt-16 md:aspect-[1.82/1] md:min-h-[580px] md:rounded-[32px] lg:min-h-[620px]`}
    >
      {/* Desktop layered scene: background photo -> giant headline -> helmet cutout foreground */}
      {!photoFailed && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-0 hidden h-full md:block md:aspect-[4/3]"
        >
          <img
            src="/images/about-civime-team.webp"
            alt=""
            width={1280}
            height={960}
            loading="lazy"
            decoding="async"
            onError={() => setPhotoFailed(true)}
            className="h-full w-full object-cover object-bottom"
          />
          {/* Seamless white wash blending the left sky into the white canvas */}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#ffffff_0%,#ffffff_10%,rgba(255,255,255,0.88)_23%,rgba(255,255,255,0)_40%)]" />
          {/* Soft top edge fade so the upper sky merges cleanly into white */}
          <div className="absolute inset-x-0 top-0 h-[14%] bg-[linear-gradient(180deg,#ffffff_0%,rgba(255,255,255,0)_100%)]" />
        </div>
      )}

      {photoFailed && (
        <div className="absolute inset-y-0 right-0 z-0 hidden w-[58%] place-content-center justify-items-center gap-3 bg-[#f4f1ec] px-6 text-center text-sm font-semibold text-forest md:grid">
          <Blueprint className="w-full max-w-52 text-bronze" />
          Team photograph unavailable
        </div>
      )}

      {/* Headline layer sitting behind the engineers' hard hats on desktop */}
      <header className="relative z-10 px-4 pt-6 text-center sm:px-8 md:pointer-events-none md:absolute md:inset-x-0 md:top-[5.5%] md:pt-0">
        <h2
          id="about-civime-title"
          className="font-poster text-[clamp(3.1rem,11.5vw,9.4rem)] leading-[0.9] tracking-[0.015em] text-[#050505] uppercase"
        >
          About CIVIME
        </h2>
      </header>

      {/* Foreground helmet & head cutout locked to exact same box as background photo */}
      {!photoFailed && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-20 hidden h-full md:block md:aspect-[4/3]"
        >
          <img
            src="/images/about-civime-team-fg.webp"
            alt=""
            width={1280}
            height={960}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-bottom"
          />
        </div>
      )}

      {/* Accessible image description for screen readers and mobile photo layout */}
      <div className="relative mx-auto mt-2 w-full max-w-[540px] md:sr-only">
        {photoFailed ? (
          <div className="grid aspect-[4/3] place-content-center justify-items-center gap-3 bg-[#f4f1ec] px-6 text-center text-sm font-semibold text-forest">
            <Blueprint className="w-full max-w-48 text-bronze" />
            Team photograph unavailable
          </div>
        ) : (
          <div className="relative aspect-[4/3] w-full overflow-hidden">
            <img
              src="/images/about-civime-team.webp"
              alt="Two civil engineers in white hard hats and orange safety vests standing in front of a modern glass building"
              width={1280}
              height={960}
              loading="lazy"
              decoding="async"
              onError={() => setPhotoFailed(true)}
              className="h-full w-full object-cover object-bottom"
            />
          </div>
        )}
      </div>

      {/* Left stacked orange gradient feature cards with custom icons */}
      <ul className="relative z-30 mx-4 mt-4 grid gap-3 sm:mx-8 sm:grid-cols-2 md:absolute md:top-[26%] md:bottom-[15%] md:left-[4.5%] md:mx-0 md:mt-0 md:flex md:w-[31%] md:min-w-[265px] md:max-w-[330px] md:flex-col md:justify-center md:gap-2.5 lg:left-[5%] lg:gap-3">
        {aboutHighlights.map(({ icon, title, body, href }) => (
          <li key={title} className="min-w-0">
            <Link
              to={href}
              className="group flex h-full min-h-[72px] items-center gap-3 rounded-[20px] border border-[#8e7f72]/75 bg-[linear-gradient(180deg,#ffffff_0%,#fffaf4_14%,#ffd3a6_58%,#ee882e_100%)] px-3.5 py-2 text-[#111111] shadow-[0_6px_16px_-8px_rgba(140,68,12,0.32),inset_0_1px_0_rgba(255,255,255,0.95)] transition-[transform,box-shadow,border-color] duration-200 hover:border-[#b35412] hover:shadow-[0_10px_22px_-8px_rgba(140,68,12,0.42)] focus-visible:outline-[#8e401b] motion-safe:hover:-translate-y-0.5 md:min-h-[68px] lg:min-h-[74px] lg:rounded-[22px] lg:px-4"
            >
              <img
                src={icon}
                alt=""
                width={256}
                height={256}
                loading="lazy"
                decoding="async"
                className="size-12 shrink-0 object-contain transition-transform duration-200 motion-safe:group-hover:scale-105 lg:size-[54px]"
              />
              <div className="min-w-0 flex-1">
                <h3 className="text-[14px] leading-tight font-extrabold tracking-[-0.01em] text-[#0c0c0c] lg:text-[15px]">
                  {title}
                </h3>
                <p className="mt-0.5 text-[12px] leading-[1.3] font-medium text-[#241b13] lg:text-[12.5px]">
                  {body}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      {/* Bottom-left curved black & orange wave footer */}
      <div className="relative z-30 mt-6 md:pointer-events-auto md:absolute md:bottom-0 md:left-0 md:mt-0 md:h-[12.5%] md:min-h-[72px] md:w-[44%] md:min-w-[390px] md:max-w-[540px]">
        {/* Curved SVG wave for md+ */}
        <svg
          aria-hidden="true"
          viewBox="0 0 520 96"
          preserveAspectRatio="none"
          className="pointer-events-none hidden h-full w-full md:block"
        >
          {/* Outer orange swoosh */}
          <path d="M0 16 C125 -12, 345 10, 515 96 L0 96 Z" fill="#e87c29" />
          {/* Inner solid black wave */}
          <path d="M0 24 C118 0, 305 26, 442 96 L0 96 Z" fill="#050505" />
        </svg>

        <div className="flex min-h-[72px] flex-wrap items-center justify-between gap-2 bg-[#050505] px-5 py-3 text-white border-t-[6px] border-[#e87c29] sm:px-8 md:absolute md:inset-0 md:min-h-0 md:flex-nowrap md:justify-start md:gap-3.5 md:border-t-0 md:bg-transparent md:pt-5 md:pr-14 md:pb-2 md:pl-8 lg:pl-10">
          <BrandMark />
          <span aria-hidden="true" className="hidden h-7 w-px bg-white/80 sm:block" />
          <span className="text-[14px] leading-none font-semibold tracking-[-0.01em] text-white sm:text-[16px] lg:text-[17px]">
            Connect. Build. <span className="text-[#e87c29]">Grow</span>
          </span>
        </div>
      </div>
    </section>
  );
}
