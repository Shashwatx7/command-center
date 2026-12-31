import type { ReactNode } from 'react';
import { PageHeader } from '@/components/shared/headings';
import { Tabs } from '@/components/ui/tabs';
import { all } from '@/lib/items';
import { useItems } from '@/store/planner';

export function PlacementHeader({ current, children }: { current: string; children: ReactNode }) {
  const items = useItems();
  return (
    <>
      <PageHeader title="Placements">{children}</PageHeader>
      <Tabs
        label="Placements"
        current={current}
        tabs={[
          { page: 'placements', label: 'Preparation', count: all(items, 'track').length },
          { page: 'applications', label: 'Applications', count: all(items, 'app').length },
        ]}
      />
    </>
  );
}
