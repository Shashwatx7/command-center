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
          { page: 'youtube', label: 'YouTube', count: count('YouTube') },
          { page: 'lfx', label: 'LFX', count: count('LFX') },
        ]}
      />
    </>
  );
}
