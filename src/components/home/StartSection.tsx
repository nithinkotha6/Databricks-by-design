"use client";

import { lessonsOfTrack } from "@/content/catalog";
import { routes } from "@/lib/routes";
import { usePreferencesStore } from "@/stores/preferences";
import { Card } from "@/components/cards/Card";
import { ButtonLink } from "@/components/ui/Button";

/**
 * Combined onboarding section on Home (`/`): the two starting doors, the optional Contoso
 * Synapse case-study story, suggested paths, and the one-paragraph factory overview.
 */
export function StartSection() {
  const track00First = lessonsOfTrack("00")[0];
  const track01Lessons = lessonsOfTrack("01");
  const track01First = track01Lessons[0];
  const track01Second = track01Lessons[1];

  const suggestedPaths = [
    {
      path: "Migrating to Databricks",
      route:
        track01First && track01Second
          ? `Track 00 (Synapse example), then Track 01 lessons "${track01First.title}" and "${track01Second.title}"`
          : "Track 00 (Synapse example), then Track 01",
    },
    { path: "Full course", route: "Tracks 01 to 14, in order" },
    { path: "Analyst or BI developer", route: "Tracks 01, 02, 03, 04, 11, 12" },
    { path: "Platform admin or governance", route: "Tracks 01, 02, 05, 10" },
  ];

  const chooseDoor = (synapseOn: boolean) => {
    usePreferencesStore.getState().setSynapseLens(synapseOn);
  };

  return (
    <div id="start-here" className="mt-14 max-w-[900px] scroll-mt-20">
      <section aria-labelledby="start-story">
        <p className="type-overline text-text-brand">Start here</p>
        <h2 id="start-story" className="mt-2 type-h2 text-text-primary">
          The story: Contoso runs out of room
        </h2>
        <p className="mt-3 type-body text-text-secondary">
          Contoso is a fictional company. Every morning its data warehouse utilization hits the ceiling. The warehouse has fixed capacity sizing, so the overnight loads and the morning report refreshes share the same fixed capacity. Every day between 4:00 a.m. and 8:00 a.m., demand is higher than the warehouse can handle, so work waits in line. The only options are to reschedule jobs or wait.
        </p>
        <p className="mt-3 type-body text-text-secondary">
          This is the recurring problem: data platforms hit the same wall when capacity is fixed in advance, shared by every workload, and sized for the worst hour. Contoso uses an Azure Synapse dedicated SQL pool, which is already at its largest size, 30,000 DWU. The numbers are illustrative assumptions, not facts about any real organization.
        </p>
        <aside className="mt-4 rounded-2 border border-border-default bg-surface-sunk p-4">
          <p className="type-body-s text-text-primary">
            Not on Synapse? Read “dedicated SQL pool” as “the fixed-size warehouse or cluster you provision ahead of time”. The problem has the same shape, and what Databricks does about it is what the lessons explain.
          </p>
        </aside>
      </section>

      <section aria-labelledby="start-doors" className="mt-10">
        <h2 id="start-doors" className="type-h2 text-text-primary">
          Where do you want to start?
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Card as="article" className="flex flex-col">
            <h3 className="type-h3 text-text-primary">I’m migrating to Databricks</h3>
            <p className="mt-2 flex-1 type-body-s text-text-secondary">
              Follow Contoso’s migration in Track 00 (using Azure Synapse as an example), then continue through the course. Synapse comparisons are switched on so you can see how each idea maps from a fixed-size warehouse.
            </p>
            {track00First && (
              <div className="mt-5">
                <ButtonLink
                  href={routes.lesson(track00First.slug, 1)}
                  variant="primary"
                  onClick={() => chooseDoor(true)}
                >
                  Start the Contoso migration
                </ButtonLink>
              </div>
            )}
          </Card>

          <Card as="article" className="flex flex-col">
            <h3 className="type-h3 text-text-primary">I’m new to Databricks, or I use another platform</h3>
            <p className="mt-2 flex-1 type-body-s text-text-secondary">
              Start with Track 01, the lakehouse, and build up from there. Synapse comparisons are switched off; you can turn them on in any lesson that offers them.
            </p>
            {track01First && (
              <div className="mt-5">
                <ButtonLink
                  href={routes.lesson(track01First.slug, 1)}
                  variant="secondary"
                  onClick={() => chooseDoor(false)}
                >
                  Start with the lakehouse
                </ButtonLink>
              </div>
            )}
          </Card>
        </div>
        <p className="mt-3 type-body-s text-text-secondary">
          You can change this at any time. Nothing is locked, and you can open any lesson from the sidebar.
        </p>
      </section>

      <section aria-labelledby="start-paths" className="mt-10">
        <h2 id="start-paths" className="type-h2 text-text-primary">
          Suggested paths
        </h2>
        <div className="mt-4 overflow-x-auto rounded-3 border border-border-default bg-surface-panel">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-border-default bg-surface-sunk">
                <th scope="col" className="px-4 py-2.5 type-label text-text-primary">
                  Path
                </th>
                <th scope="col" className="px-4 py-2.5 type-label text-text-primary">
                  Tracks
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {suggestedPaths.map((row) => (
                <tr key={row.path}>
                  <td className="px-4 py-2.5 align-top type-body-s font-medium text-text-primary">{row.path}</td>
                  <td className="px-4 py-2.5 align-top type-body-s text-text-secondary">{row.route}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="start-factory" className="mt-10">
        <h2 id="start-factory" className="type-h2 text-text-primary">
          The factory, in one paragraph
        </h2>
        <p className="mt-3 type-body text-text-secondary">
          The lessons explain Databricks through a fictional factory: data arrives at the receiving docks, is stored in the ledger room, is processed on the assembly floor, and is governed by the security office. In any lesson, switch Factory | Technical to see the plain Databricks names on the same scene.
        </p>
      </section>
    </div>
  );
}
