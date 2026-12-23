import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { routes } from "@/lib/routes";
import { FIELD_GUIDE, FIELD_GUIDE_CATEGORIES, getCategory, objectsInCategory } from "@/content/field-guide";
import { getLessonMeta } from "@/content/catalog";
import { ObjectGlyph } from "@/components/icons/ObjectGlyph";
import { RichText } from "@/components/ui/RichText";
import { SceneGround } from "@/components/lesson/SceneGround";
import type { FieldGuideObject } from "@/types/dictionary";

/**
 * Field Guide — Visual Bible 11.5: section 15 rendered as browsable cards. Each card shows the
 * object's glyph, factory name, and real name. Called the Field Guide, not a "catalog", to
 * avoid confusion with Unity Catalog.
 */
export function FieldGuideIndex() {
  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <header className="max-w-[760px]">
        <p className="type-overline text-text-secondary">Visual dictionary</p>
        <h1 className="mt-2 type-display text-text-primary">Field Guide</h1>
        <p className="mt-3 type-body-l text-text-secondary">
          Every object on the campus, with its Azure Databricks name. The same object looks the same in all 59 lessons:{" "}
          {FIELD_GUIDE.length} objects in {FIELD_GUIDE_CATEGORIES.length} groups.
        </p>
      </header>
      <nav aria-label="Field Guide groups" className="mt-6 flex flex-wrap gap-2">
        {FIELD_GUIDE_CATEGORIES.map((c) => (
          <a
            key={c.slug}
            href={`#${c.slug}`}
            className="inline-flex h-7 items-center rounded-1 border border-border-default bg-surface-raised px-2 type-label text-text-primary hover:bg-surface-hover"
          >
            {c.title}
          </a>
        ))}
      </nav>
      {FIELD_GUIDE_CATEGORIES.map((category) => (
        <section key={category.slug} id={category.slug} aria-labelledby={`${category.slug}-title`} className="mt-10 scroll-mt-20">
          <h2 id={`${category.slug}-title`} className="flex items-baseline gap-3 type-h2 text-text-primary">
            {category.title}
            <span className="type-mono-s text-text-secondary">{objectsInCategory(category).length}</span>
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {objectsInCategory(category).map((o) => (
              <li key={o.id}>
                <FieldGuideCard object={o} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function FieldGuideCard({ object }: { object: FieldGuideObject }) {
  return (
    <Link
      href={routes.guide(object.id)}
      className="flex h-full items-start gap-3 rounded-3 border border-border-default bg-surface-raised p-4 shadow-e1 transition-colors duration-80 ease-standard hover:bg-surface-hover"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-2 bg-surface-sunk text-text-primary">
        <ObjectGlyph id={object.id} size={32} />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="type-body font-semibold text-text-primary">{object.factoryName}</span>
        <RichText text={object.concept} className="line-clamp-2 type-body-s text-text-secondary" />
        <span className="mt-1 type-mono-xs text-text-secondary">{object.id}</span>
      </span>
    </Link>
  );
}

/** One Field Guide entry: the sprite slot, both names, looks, material and size, states, and "Seen in". */
export function FieldGuideEntry({ object }: { object: FieldGuideObject }) {
  const category = getCategory(object.category);
  const seenIn = object.seenIn.map((slug) => getLessonMeta(slug)).filter((l) => !!l);
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Link href={routes.guide()} className="inline-flex items-center gap-1 type-label text-text-link hover:underline">
        <ArrowLeft size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
        Field Guide{category ? ` · ${category.title}` : ""}
      </Link>
      <div className="mt-4 grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-4 border border-border-default">
          <SceneGround floor="none" />
          <div className="absolute inset-0 flex items-center justify-center text-text-primary">
            <ObjectGlyph id={object.id} size={96} />
          </div>
          <span className="absolute bottom-3 left-3 rounded-1 border border-plate-border bg-plate-bg px-2 py-1 type-sign-m text-plate-text">
            {object.factoryName}
          </span>
        </div>
        <div className="min-w-0">
          <p className="type-mono-s text-text-secondary">{object.id}</p>
          <h1 className="mt-1 type-h1 text-text-primary">{object.factoryName}</h1>
          <p className="mt-1 type-mono-m text-text-primary">
            <RichText text={object.concept} codeClassName="text-text-primary" />
          </p>
          <dl className="mt-6 flex flex-col gap-5">
            <div>
              <dt className="type-overline text-text-secondary">Looks like</dt>
              <dd className="mt-1 type-body-l text-text-primary">
                <RichText text={object.looksLike} />
              </dd>
            </div>
            <div>
              <dt className="type-overline text-text-secondary">Material · size</dt>
              <dd className="mt-1 type-mono-s text-text-primary">
                <RichText text={object.materialSize} />
              </dd>
            </div>
            <div>
              <dt className="type-overline text-text-secondary">States</dt>
              <dd className="mt-2 flex flex-wrap gap-2">
                {object.states.map((state) => (
                  <span key={state} className="inline-flex min-h-6 items-center rounded-1 border border-border-default bg-surface-raised px-2 type-label text-text-primary">
                    <RichText text={state} />
                  </span>
                ))}
              </dd>
            </div>
            <div>
              <dt className="type-overline text-text-secondary">Seen in</dt>
              <dd className="mt-1">
                {seenIn.length ? (
                  <ul className="flex flex-col gap-1">
                    {seenIn.map((l) => (
                      <li key={l.slug}>
                        <Link href={routes.lesson(l.slug)} className="type-body-s text-text-link hover:underline">
                          {l.code} · {l.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="type-body-s text-text-secondary">Appears as its lessons are built.</span>
                )}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
