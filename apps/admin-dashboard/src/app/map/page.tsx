'use client';

import React from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { IncidentMapViewer } from '../../components/map/IncidentMapViewer';
import {
  SYNTHETIC_FACILITIES,
  SYNTHETIC_INCIDENTS,
  SYNTHETIC_RESPONDERS,
} from '../../services/syntheticData';

export default function MapPage() {
  return (
    <DashboardLayout>
      <div className="h-[calc(100vh-140px)] flex flex-col">
        <IncidentMapViewer
          incidents={SYNTHETIC_INCIDENTS}
          responders={SYNTHETIC_RESPONDERS}
          facilities={SYNTHETIC_FACILITIES}
        />
      </div>
    </DashboardLayout>
  );
}
