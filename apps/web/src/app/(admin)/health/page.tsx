import type { ReactElement } from 'react';
import { TractionDashboard } from '../../../components/admin/traction-dashboard';
import { getSystemReadiness, getTractionSnapshot } from '../../../lib/telemetry/funnel-store';
import type { TractionApiResponse } from '../../../lib/telemetry/types';

export const dynamic = 'force-dynamic';

export default function AdminHealthPage(): ReactElement {
  const initialData: TractionApiResponse = {
    ok: true,
    generatedAt: new Date().toISOString(),
    readiness: getSystemReadiness(),
    metrics: getTractionSnapshot(),
  };

  return <TractionDashboard initialData={initialData} />;
}
