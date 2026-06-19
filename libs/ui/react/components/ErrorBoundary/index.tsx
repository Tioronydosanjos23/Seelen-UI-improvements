import React from "react";

interface Props {
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[ErrorBoundary]", error, info);
  }

  private handleReload = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            height: "100vh",
            fontFamily: "system-ui, sans-serif",
            color: "var(--color-gray-700, #444)",
            backgroundColor: "var(--color-gray-50, #fafafa)",
            padding: "2rem",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "2rem", marginBottom: "1rem" }}>⚠️</div>
          <h2 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.5rem" }}>
            Algo deu errado
          </h2>
          <p style={{ fontSize: "0.8rem", color: "var(--color-gray-500, #888)", marginBottom: "1rem" }}>
            {this.state.error?.message || "Erro desconhecido"}
          </p>
          <button
            onClick={this.handleReload}
            style={{
              padding: "0.5rem 1rem",
              fontSize: "0.8rem",
              border: "1px solid var(--color-gray-300, #ddd)",
              borderRadius: "6px",
              backgroundColor: "var(--color-gray-100, #eee)",
              cursor: "pointer",
            }}
          >
            Tentar novamente
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
