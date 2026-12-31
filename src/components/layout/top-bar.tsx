import { QuickBox } from '@/features/search/quick-box';
import { useDaily } from './use-daily';
import { Button } from '@/components/ui/button';
import { setDock, useUi } from '@/store/ui';

export function TopBar() {
  const dock = useUi((s) => s.dock);
  const { done, total } = useDaily();
  return (
    <div className="topbar">
      <QuickBox />
      <Button
        id="dock-button"
        className="dock-button"
        aria-controls="dock"
        aria-expanded={dock}
        onClick={() => setDock(!dock, true)}
      >
        To-do
        <b>
          {done}/{total}
        </b>
      </Button>
    </div>
  );
}
