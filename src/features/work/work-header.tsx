import type { ReactNode } from 'react';
import { PageHeader } from '@/components/shared/headings';
import { Tabs } from '@/components/ui/tabs';
import { all, ownProjects } from '@/lib/items';
import { useItems } from '@/store/planner';

export function WorkHeader({ current, children }: { current: string; children: ReactNode }) {
  const items = useItems();
  const count = (channel: string) => all(items, 'post').filter((p) => p.channel === channel).length;
  return (
    <>
      <PageHeader title="My work">{children}</PageHeader>
      <Tabs
        label="My work"
        current={current}
        tabs={[
          { page: 'work', label: 'Projects', count: ownProjects(items).length },
          { page: 'writing', label: 'Writing', count: count('Writing') },
          { page: 'instagram', label: 'Instagram', count: count('Instagram') },
          { page: 'lfx', label: 'LFX', count: count('LFX') },
        ]}
      />
    </>
  );
}
