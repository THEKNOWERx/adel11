'use client';

import React from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { IncidentMapViewer } from '../../components/map/IncidentMapViewer';

export default function MapPage() {
  return (
    <DashboardLayout>
      <div className="h-[calc(100vh-140px)] flex flex-col">
        <IncidentMapViewer />
      </div>
    </DashboardLayout>
  );
}
