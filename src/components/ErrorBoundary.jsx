import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="fixed inset-0 flex items-center justify-center bg-[#05070A] p-6 text-center">
            <div className="max-w-md rounded-2xl border border-white/10 bg-[#0B0F16] p-6">
              <h2 className="font-display text-lg font-medium text-[#EDF1F5]">
                3D viewport unavailable
              </h2>
              <p className="mt-2 text-sm text-[#8290A2]">
                WebGL rendering could not be initialized on this device. All engineering specifications remain accessible below.
              </p>
            </div>
          </div>
        )
      );
    }

    return this.props.children;
  }
}
