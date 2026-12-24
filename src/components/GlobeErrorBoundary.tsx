import React from 'react';

interface GlobeErrorBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface GlobeErrorBoundaryState {
  hasError: boolean;
}

export class GlobeErrorBoundary extends React.Component<
  GlobeErrorBoundaryProps,
  GlobeErrorBoundaryState
> {
  constructor(props: GlobeErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): GlobeErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}
