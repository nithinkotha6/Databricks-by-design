import Link from "next/link";
import { routes } from "@/lib/routes";
import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col items-start px-4 py-16 sm:px-6 lg:px-8">
      <p className="type-overline text-text-secondary">404</p>
      <h1 className="mt-2 type-h1 text-text-primary">That machine isn’t on the campus.</h1>
      <p className="mt-3 type-body-l text-text-secondary">
        The lesson, step, or object you followed doesn’t exist. Every lesson starts at step 1, and the Field Guide lists every object.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink href={routes.home()} variant="primary">
          Back to the campus
        </ButtonLink>
        <ButtonLink href={routes.guide()}>Open the Field Guide</ButtonLink>
      </div>
      <p className="mt-6 type-body-s text-text-secondary">
        Looking for something specific? <Link href={routes.home()} className="text-text-link hover:underline">Search from any page</Link> with ⌘K or Ctrl K.
      </p>
    </div>
  );
}
