import { Component, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface Props {
  /** going to another address gives the page a fresh try */
  address: string;
  children: ReactNode;
}

/** Keeps the rest of the planner usable when one page fails. */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidUpdate(before: Props) {
    if (this.state.failed && before.address !== this.props.address)
      this.setState({ failed: false });
  }
  componentDidCatch(error: unknown) {
    console.error(error);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="start">
        <h2>This page could not be shown</h2>
        <p>Your data is safe. Reload to try again.</p>
        <div>
          <Button variant="primary" onClick={() => location.reload()}>
            Reload
          </Button>
        </div>
      </section>
    );
  }
}
