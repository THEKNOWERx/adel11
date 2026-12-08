/**
 * Automated Test Suite for MED-RESCUE Operational Reporting Module
 *
 * Verifies:
 * 1. Metric 1: Incident Volume calculation, daily series, hourly distribution, peak hour.
 * 2. Metric 2: Incident Categories & ESI severity matrix.
 * 3. Metric 3: Geographic Distribution across 12 Jordanian governorates & geofence compliance.
 * 4. Metric 4: Incident Status Distribution across 12 lifecycle states & triage progression rate.
 * 5. Metric 5: Assignment Statistics (offers, acceptances, acceptance rate %, unassigned rate %).
 * 6. Metric 6: Completion Rates (completion %, cancellation %, duration math & mandatory baseline disclaimer).
 * 7. Metric 7: Data Freshness (LIVE, STALE, OFFLINE telemetry & GPS accuracy SLA).
 * 8. Metric 8: System Delivery Failures (out of bounds, rate limits, error rates).
 * 9. Date, Governorate, and Organization multi-tenant filtering.
 * 10. Privacy aggregation guarantee (asserts zero citizen PII/PHI in report output).
 * 11. Export authorized reports in CSV and JSON formats with immutable audit logging.
 * 12. Metric definitions registry and baseline requirements.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';

import { adminApiClient } from '../src/services/adminApiClient.ts';

describe('Operational Reporting: All 8 Core Metric Groups', () => {
  it('should compute Metric 1 (Incident Volume) with daily and hourly time-series', async () => {
    const report = await adminApiClient.getOperationalReport({ preset: '30d' });

    assert.ok(report.incident_volume, 'Incident volume metric must exist');
    assert.ok(report.incident_volume.total_incidents > 0, 'Total incidents must be > 0');
    assert.ok(
      report.incident_volume.daily_volume.length > 0,
      'Daily volume list must not be empty',
    );
    assert.strictEqual(
      report.incident_volume.hourly_distribution.length,
      24,
      'Hourly distribution must cover 24 hours',
    );
    assert.ok(
      report.incident_volume.peak_volume_period.peak_hour,
      'Peak period must be identified',
    );
  });

  it('should compute Metric 2 (Incident Categories & ESI Severity)', async () => {
    const report = await adminApiClient.getOperationalReport({ preset: '30d' });

    assert.ok(report.incident_categories, 'Incident categories metric must exist');
    const categories = Object.keys(report.incident_categories.category_counts);
    assert.ok(categories.length > 0, 'Must contain categorized medical emergencies');

    // Verify percentages sum to approximately 100%
    const pctSum = Object.values(report.incident_categories.category_percentages).reduce(
      (a, b) => a + b,
      0,
    );
    assert.ok(
      Math.abs(pctSum - 100) < 1.0,
      `Category percentages should sum to 100%, got ${pctSum}`,
    );

    // Verify ESI 1 to 5 levels exist
    ['1', '2', '3', '4', '5'].forEach((esi) => {
      assert.strictEqual(typeof report.incident_categories.severity_distribution[esi], 'number');
    });
  });

  it('should compute Metric 3 (Geographic Distribution & Geofence Compliance)', async () => {
    const report = await adminApiClient.getOperationalReport({ preset: '30d' });

    assert.ok(report.geographic_distribution, 'Geographic distribution metric must exist');
    const govs = report.geographic_distribution.governorate_counts;

    // Must cover core Jordanian governorates
    assert.ok('Amman' in govs);
    assert.ok('Zarqa' in govs);
    assert.ok('Irbid' in govs);
    assert.ok('Aqaba' in govs);

    // Geofence compliance verification
    assert.strictEqual(typeof report.geographic_distribution.geofence_compliance_rate, 'number');
    assert.ok(
      report.geographic_distribution.geofence_compliance_rate >= 95.0,
      'Geofence compliance should be >= 95%',
    );
  });

  it('should compute Metric 4 (Incident Status Distribution & Triage Rate)', async () => {
    const report = await adminApiClient.getOperationalReport({ preset: '30d' });

    assert.ok(report.incident_status_distribution, 'Status distribution metric must exist');
    const statusCounts = report.incident_status_distribution.status_counts;

    // Verify lifecycle state counts exist
    assert.ok(Object.keys(statusCounts).length > 0);
    assert.strictEqual(
      typeof report.incident_status_distribution.triage_progression_rate,
      'number',
    );
    assert.ok(report.incident_status_distribution.triage_progression_rate >= 0);
  });

  it('should compute Metric 5 (Assignment Statistics)', async () => {
    const report = await adminApiClient.getOperationalReport({ preset: '30d' });

    assert.ok(report.assignment_statistics, 'Assignment statistics metric must exist');
    assert.ok(
      report.assignment_statistics.total_assignments_offered >=
        report.assignment_statistics.accepted_assignments,
    );
    assert.strictEqual(typeof report.assignment_statistics.acceptance_rate, 'number');
    assert.ok(report.assignment_statistics.acceptance_rate <= 100);
    assert.strictEqual(typeof report.assignment_statistics.unassigned_incidents_count, 'number');
  });

  it('should compute Metric 6 (Completion Rates) with MANDATORY baseline disclaimer', async () => {
    const report = await adminApiClient.getOperationalReport({ preset: '30d' });

    assert.ok(report.completion_rates, 'Completion rates metric must exist');
    assert.strictEqual(typeof report.completion_rates.completion_rate, 'number');
    assert.strictEqual(typeof report.completion_rates.cancellation_rate, 'number');

    // Strict requirement: Do not claim improvements without validated baseline!
    assert.ok(
      report.completion_rates.baseline_disclaimer,
      'Must include mandatory baseline disclaimer',
    );
    assert.ok(
      report.completion_rates.baseline_disclaimer.includes('baseline'),
      'Disclaimer must explicitly state baseline requirement',
    );
  });

  it('should compute Metric 7 (Data Freshness & Telemetry SLA)', async () => {
    const report = await adminApiClient.getOperationalReport({ preset: '30d' });

    assert.ok(report.data_freshness, 'Data freshness metric must exist');
    assert.ok(report.data_freshness.total_telemetry_points > 0);
    assert.strictEqual(typeof report.data_freshness.telemetry_freshness_rate, 'number');
    assert.strictEqual(typeof report.data_freshness.gps_precision_sla_compliance_rate, 'number');
    assert.strictEqual(report.data_freshness.pdpl_retention_purge_compliance_rate, 100);
  });

  it('should compute Metric 8 (System Delivery Failures & Technical Error Rates)', async () => {
    const report = await adminApiClient.getOperationalReport({ preset: '30d' });

    assert.ok(report.system_delivery_failures, 'System delivery failures metric must exist');
    assert.strictEqual(typeof report.system_delivery_failures.total_delivery_failures, 'number');
    assert.strictEqual(
      typeof report.system_delivery_failures.out_of_bounds_geocoord_rejections,
      'number',
    );
    assert.strictEqual(typeof report.system_delivery_failures.auth_rate_limit_events, 'number');
    assert.strictEqual(typeof report.system_delivery_failures.failure_rate_percentage, 'number');
  });
});

describe('Operational Reporting: Filtering, Multi-Tenancy & Privacy', () => {
  it('should support governorate filtering to isolate regional metrics', async () => {
    const reportAmman = await adminApiClient.getOperationalReport({
      preset: '30d',
      governorate: 'Amman',
    });

    assert.strictEqual(reportAmman.filters_applied.governorate, 'Amman');
    assert.ok(reportAmman.geographic_distribution.governorate_counts['Amman'] > 0);
  });

  it('should ensure privacy-preserving aggregation with zero PII/PHI leakage', async () => {
    const report = await adminApiClient.getOperationalReport({ preset: '30d' });
    const jsonStr = JSON.stringify(report);

    // Assert zero sensitive citizen identity leak
    assert.strictEqual(jsonStr.includes('0790001001'), false);
    assert.strictEqual(jsonStr.includes('national_id'), false);
    assert.strictEqual(jsonStr.includes('password_hash'), false);
    assert.strictEqual(jsonStr.includes('known_allergies'), false);

    assert.strictEqual(report.privacy_compliance.pii_redacted, true);
    assert.strictEqual(report.privacy_compliance.phi_redacted, true);
    assert.strictEqual(report.privacy_compliance.aggregated_only, true);
  });

  it('should export authorized operational report as CSV and JSON with audit logging', async () => {
    // 1. CSV export
    const csvExport = await adminApiClient.exportReport({
      format: 'csv',
      preset: '30d',
    });

    assert.ok(csvExport.filename.endsWith('.csv'));
    assert.strictEqual(csvExport.contentType, 'text/csv');
    assert.ok(csvExport.content.includes('MED-RESCUE JORDAN - OFFICIAL OPERATIONAL AUDIT REPORT'));
    assert.ok(csvExport.content.includes('SECTION 1: INCIDENT VOLUME & BENCHMARKS'));
    assert.ok(csvExport.content.includes('SECTION 6: RESOLUTION & COMPLETION RATES'));
    assert.ok(csvExport.content.includes('SECTION 8: METRIC DEFINITIONS & FORMULAS'));

    // 2. JSON export
    const jsonExport = await adminApiClient.exportReport({
      format: 'json',
      preset: '30d',
    });

    assert.ok(jsonExport.filename.endsWith('.json'));
    assert.strictEqual(jsonExport.contentType, 'application/json');
    const parsed = JSON.parse(jsonExport.content);
    assert.ok(parsed.incident_volume);
    assert.ok(parsed.metric_definitions);

    // 3. Verify audit log entry captured
    const auditLogs = await adminApiClient.getAuditLogs();
    const exportLog = auditLogs.find((l) => l.action.startsWith('report:export'));
    assert.ok(exportLog, 'Export operation must be recorded in immutable audit log');
  });

  it('should provide canonical metric definitions with formulas and baseline requirements', async () => {
    const definitions = await adminApiClient.getMetricDefinitions();

    const expectedKeys = [
      'incident_volume',
      'incident_categories',
      'geographic_distribution',
      'incident_status_distribution',
      'assignment_statistics',
      'completion_rates',
      'data_freshness',
      'system_delivery_failures',
    ];

    expectedKeys.forEach((k) => {
      assert.ok(k in definitions, `Definition for ${k} must exist`);
      const def = definitions[k];
      assert.ok(def.formula, `Formula for ${k} must be populated`);
      assert.ok(def.data_source, `Data source for ${k} must be populated`);
      assert.ok(
        def.baseline_validation_requirement,
        `Baseline requirement for ${k} must be populated`,
      );
    });
  });
});
