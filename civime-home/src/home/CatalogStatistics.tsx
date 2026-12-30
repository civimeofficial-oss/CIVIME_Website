import { projects, categories, specialties, engineers } from "../data/catalog";
import { Icon, type IconName } from "../components/Artwork";

export function CatalogStatistics() {
  const catalogFigures = [
    { icon: "folder", value: projects.length, label: "Completed Projects" },
    { icon: "building", value: categories.length, label: "Project Categories" },
    { icon: "people", value: specialties.length, label: "Specializations" },
    { icon: "people", value: engineers.length, label: "Verified Engineers" },
  ] satisfies { icon: IconName; value: number; label: string }[];
  return (
    <section
      aria-label="Live CIVIME marketplace counts"
      className="relative z-10 mx-auto -mt-5 w-[84%] max-w-[1120px] rounded-[20px] border border-bronze/35 bg-linen/85 px-3 py-2 shadow-[0_12px_28px_#292b2712,inset_0_1px_0_#ffffffb3] backdrop-blur-md sm:-mt-7 sm:px-5"
    >
      <dl className="grid grid-cols-2 md:grid-cols-4">
        {catalogFigures.map(({ icon, value, label }, i) => (
          <div
            key={label}
            className={`flex min-w-0 flex-col items-start gap-2.5 p-3.5 sm:flex-row sm:items-center sm:gap-3 sm:p-5 md:flex-col md:items-start lg:flex-row lg:items-center xl:gap-4 xl:px-7 ${i % 2 ? "border-l border-[#e7d6c8]" : i === 2 ? "md:border-l md:border-[#e7d6c8]" : ""} ${i > 1 ? "border-t border-[#e7d6c8] md:border-t-0" : ""}`}
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-[13px] border border-[#f2d9c3] bg-[#ffead8]/80 text-[#a63b0d] xl:size-12">
              <Icon name={icon} size={21} />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <dt className="text-sm leading-snug font-medium text-charcoal">{label}</dt>
              <dd className="order-first font-editorial text-[clamp(2rem,3.5vw,3.2rem)] leading-none tracking-tight text-forest">
                {value}
              </dd>
            </div>
          </div>
        ))}
      </dl>
      <p className="flex items-center justify-center gap-2.5 border-t border-rule px-2 pt-3 pb-1.5 text-sm leading-snug text-[#53483e] sm:justify-start sm:px-3">
        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-copper" />
        Counts update from CIVIME completed projects and approved engineer profiles.
      </p>
    </section>
  );
}
