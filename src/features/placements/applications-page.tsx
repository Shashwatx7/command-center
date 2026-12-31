import { AnimatedList, AnimatedRow } from '@/components/shared/animated-list';
import { Dots } from '@/components/shared/dots';
import { Due } from '@/components/shared/due';
import { SectionHeader } from '@/components/shared/headings';
import { StartPanel } from '@/components/shared/start-panel';
import { WebLink } from '@/components/shared/web-link';
import { Button } from '@/components/ui/button';
import { APPLICATION_STAGES } from '@/lib/constants';
import { all, byDue } from '@/lib/items';
import { patchItem, useItems } from '@/store/planner';
import { openEdit, openForm } from '@/store/ui';
import { PlacementHeader } from './placement-tabs';

export function ApplicationsPage() {
  const list = all(useItems(), 'app').sort(byDue);
  const add = (label: string) => (
    <Button variant="primary" onClick={() => openForm('app')}>
      {label}
    </Button>
  );
  return (
    <>
      <PlacementHeader current="applications">{add('Add application')}</PlacementHeader>
      {!list.length && (
        <StartPanel
          title="Track every internship and job application"
          text="Keep the company, role, stage and next date together. Test and interview dates also go on your calendar."
        >
          {add('Add an application')}
        </StartPanel>
      )}
      {APPLICATION_STAGES.map((stage) => {
        const here = list.filter((x) => (x.stage || APPLICATION_STAGES[0]) === stage);
        if (!here.length) return null;
        return (
          <section key={stage} className="mb-7">
            <SectionHeader title={stage}>
              <span className="dim">{here.length}</span>
            </SectionHeader>
            <AnimatedList>
              {here.map((x) => (
                <AnimatedRow key={x.id} className="row">
                  <Button variant="row" onClick={() => openEdit('app', x.id)}>
                    {x.title}
                    <small>
                      <Dots>
                        {x.role}
                        {stage !== 'Closed' && x.due && <Due date={x.due} />}
                      </Dots>
                    </small>
                  </Button>
                  <WebLink href={x.link} />
                  <select
                    aria-label={`Stage of ${x.title}`}
                    className="w-[130px] flex-none"
                    value={stage}
                    onChange={(e) => patchItem<'app'>(x.id, { stage: e.target.value })}
                  >
                    {APPLICATION_STAGES.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </AnimatedRow>
              ))}
            </AnimatedList>
          </section>
        );
      })}
    </>
  );
}
