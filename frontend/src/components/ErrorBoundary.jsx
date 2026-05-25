import { Component } from 'react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <main className="page">
          <div className="alert alert--error">
            Something went wrong while rendering this page.
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

