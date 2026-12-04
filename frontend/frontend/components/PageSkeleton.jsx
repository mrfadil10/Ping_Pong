import React from "react";

function PageSkeleton({ compact = false }) {
  if (compact) {
    return (
      <div className="skeleton-card" aria-busy="true" aria-label="Loading">
        <div className="skeleton-line lg" />
        <div className="skeleton-line md" />
        <div className="skeleton-block" />
      </div>
    );
  }

  return (
    <div className="skeleton-page" aria-busy="true" aria-label="Loading">
      <div className="skeleton-grid">
        <div className="skeleton-card">
          <div className="skeleton-line lg" />
          <div className="skeleton-line md" />
          <div className="skeleton-block" />
        </div>
        <div className="skeleton-card">
          <div className="skeleton-line lg" />
          <div className="skeleton-line sm" />
          <div className="skeleton-block" />
        </div>
      </div>
    </div>
  );
}

export default PageSkeleton;
