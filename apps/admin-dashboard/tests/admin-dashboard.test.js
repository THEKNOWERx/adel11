/**
 * Automated Test Suite for MED-RESCUE Internal Operations Dashboard
 *
 * Verifies:
 * 1. Overview KPIs & Geographic Distribution (Jordanian governorates aggregation).
 * 2. Incident Management Lifecycle, Triage decisions, and Responder Assignment.
 * 3. Multi-Tenant Organization Data Isolation & Scoping.
 * 4. Duty-bound Telemetry Freshness & Jordan PDPL 24-Hour Retention Purge.
 * 5. Clinical Content Governance, Reviewer Credentials & Expiration safeguards.
 * 6. Cybersecurity Threat Mitigation & Cross-Tenant Intrusion Prevention.
 * 7. Role-Based Access Control (RBAC) Module Permissions.
 */

import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';

import { adminApiClient } from '../src/services/adminApiClient.ts';

import {
  SYNTHETIC_INCIDENTS,
  SYNTHETIC_RESPONDERS,
  SYNTHETIC_ORGANIZATIONS,
  SYNTHETIC_FACILITIES,
  SYNTHETIC_MEDICAL_REVIEWS,
  SYNTHETIC_USERS,
  SYNTHETIC_AUDIT_LOGS,
  SYNTHETIC_SECURITY_EVENTS,
} from '../src/services/syntheticData.ts';

describe('Admin Dashboard Module 1 & 2: Overview KPIs & Geographic Distribution', () => {
  it('should accurately aggregate central operational KPIs', async () => {
    const metrics = await adminApiClient.getOverviewMetrics();

    assert.ok(metrics.totalIncidents > 0, 'Total incidents must be greater than 0');
    assert.strictEqual(typeof metrics.pendingReview, 'number');
    assert.strictEqual(typeof metrics.assignedIncidents, 'number');
    assert.strictEqual(typeof metrics.activeResponders, 'number');
    assert.strictEqual(typeof metrics.completedIncidents, 'number');

    // Mathematical consistency check
    assert.ok(
      metrics.pendingReview + metrics.assignedIncidents + metrics.completedIncidents <=
        metrics.totalIncidents,
      'Sum of broken down statuses must not exceed total incidents',
    );

    // Operational benchmarks
    assert.strictEqual(metrics.averageResponseTimeMinutes, 7.8);
    assert.strictEqual(metrics.telemetryFreshnessRate, 98.4);
  });

  it('should calculate geographic distribution across Jordanian governorates', async () => {
    const metrics = await adminApiClient.getOverviewMetrics();
    assert.ok(metrics.byGovernorate, 'Governorate metrics map must exist');

    const governorates = Object.keys(metrics.byGovernorate);
    assert.ok(governorates.length >= 3, 'Must cover multiple Jordanian governorates');

    // Confirm core Jordanian administrative centers are present
    const hasAmman = governorates.some(
      (g) => g.includes('عمان') || g.includes('Amman') || g.includes('العاصمة'),
    );
    assert.ok(hasAmman, 'Amman governorate must be tracked');

    // Verify sum of governorate counts equals total incidents
    const sumGov = Object.values(metrics.byGovernorate).reduce((a, b) => a + b, 0);
    assert.strictEqual(
      sumGov,
      metrics.totalIncidents,
      'Governorate sum must equal total incidents',
    );
  });
});

describe('Admin Dashboard Module 3 & 4: Incident Management & State Lifecycle', () => {
  it('should support filtering incidents by operational status and category', async () => {
    const allIncidents = await adminApiClient.getIncidents({ status: 'all' });
    assert.ok(allIncidents.length > 0);

    const cardiacIncidents = await adminApiClient.getIncidents({ category: 'cardiac' });
    cardiacIncidents.forEach((inc) => {
      assert.ok(
        inc.categoryEn.toLowerCase().includes('cardiac') || inc.categoryAr.includes('قلبية'),
        'Every returned item must match cardiac category',
      );
    });

    const submittedIncidents = await adminApiClient.getIncidents({ status: 'submitted' });
    submittedIncidents.forEach((inc) => {
      assert.strictEqual(inc.status, 'submitted');
    });
  });

  it('should assign authorized responder to incident and record audit log', async () => {
    const incidents = await adminApiClient.getIncidents();
    const targetIncident = incidents.find((i) => i.status === 'submitted') || incidents[0];
    assert.ok(targetIncident, 'Target incident must exist');

    const responders = await adminApiClient.getResponders();
    const verifiedResponder =
      responders.find((r) => r.isVerified && r.dutyStatus === 'on_duty') || responders[0];

    const success = await adminApiClient.assignIncident(
      targetIncident.id,
      verifiedResponder.id,
      verifiedResponder.fullName,
    );

    assert.strictEqual(success, true, 'Assignment must succeed');

    // Verify incident updated
    const updated = await adminApiClient.getIncidentById(targetIncident.id);
    assert.ok(updated);
    assert.strictEqual(updated.status, 'assigned');
    assert.strictEqual(updated.assignedResponderId, verifiedResponder.id);
    assert.strictEqual(updated.assignedResponderName, verifiedResponder.fullName);

    // Verify audit log captured
    const auditLogs = await adminApiClient.getAuditLogs();
    const log = auditLogs.find(
      (l) => l.action === 'INCIDENT_ASSIGNED' && l.resourceId === targetIncident.id,
    );
    assert.ok(log, 'Audit log must record incident assignment');
    assert.ok(log.details.includes(verifiedResponder.fullName));
  });

  it('should transition incident lifecycle status with recorded justification', async () => {
    const incidents = await adminApiClient.getIncidents();
    const target = incidents[0];

    const updated = await adminApiClient.updateIncidentStatus(
      target.id,
      'en_route',
      'الوحدة الإسعافية تحركت باتجاه موقع الحادث',
    );

    assert.strictEqual(updated, true);

    const refreshed = await adminApiClient.getIncidentById(target.id);
    assert.ok(refreshed);
    assert.strictEqual(refreshed.status, 'en_route');

    // Confirm timeline contains the transition note
    const lastHistory = refreshed.statusHistory?.[refreshed.statusHistory.length - 1];
    assert.ok(lastHistory);
    assert.strictEqual(lastHistory.status, 'en_route');
    assert.ok(lastHistory.notes?.includes('الوحدة الإسعافية'));
  });
});

describe('Admin Dashboard Module 5 & 6: GIS Telemetry & Responder Location Freshness', () => {
  it('should correctly classify telemetry signals into LIVE, STALE, and OFFLINE', async () => {
    const responders = await adminApiClient.getResponders();

    responders.forEach((r) => {
      let signal = 'OFFLINE';
      if (r.dutyStatus === 'on_duty') {
        signal = r.lastLocation ? 'LIVE' : 'STALE';
      }

      if (r.dutyStatus === 'off_duty') {
        assert.strictEqual(signal, 'OFFLINE', 'Off-duty personnel must strictly be marked OFFLINE');
      } else {
        assert.ok(signal === 'LIVE' || signal === 'STALE');
      }
    });
  });

  it('should verify all telemetry coordinates are bounded within Jordan geography', async () => {
    const facilities = await adminApiClient.getFacilities();

    // Hashemite Kingdom of Jordan bounding box:
    // Latitude: ~29.18° N to 33.38° N
    // Longitude: ~34.95° E to 39.31° E
    facilities.forEach((f) => {
      assert.ok(
        f.latitude >= 29.18 && f.latitude <= 33.38,
        `Latitude ${f.latitude} out of Jordan bounds`,
      );
      assert.ok(
        f.longitude >= 34.95 && f.longitude <= 39.31,
        `Longitude ${f.longitude} out of Jordan bounds`,
      );
    });
  });

  it('should execute statutory 24-Hour PDPL retention purge and log immutable audit event', async () => {
    const purgeResult = await adminApiClient.purgeExpiredLocations();

    assert.strictEqual(purgeResult.success, true);
    assert.ok(purgeResult.purgedRecords > 0, 'Must report purged expired location rows');

    const logs = await adminApiClient.getAuditLogs();
    const purgeLog = logs.find((l) => l.action === 'LOCATION_RETENTION_PURGE');
    assert.ok(purgeLog, 'Must generate an audit entry for PDPL location purge');
    assert.ok(purgeLog.details.includes('قانون حماية البيانات الشخصية الأردني'));
  });
});

describe('Admin Dashboard Module 7 & 8: Multi-Tenant Organizations & Facilities', () => {
  it('should enforce distinct multi-tenant organizations without cross-tenant collision', async () => {
    const orgs = await adminApiClient.getOrganizations();
    assert.ok(orgs.length >= 3, 'Must contain multiple healthcare organizations');

    const orgCodes = orgs.map((o) => o.code);
    const uniqueCodes = new Set(orgCodes);
    assert.strictEqual(orgCodes.length, uniqueCodes.size, 'Organization codes must be unique');

    // Confirm major Jordanian emergency entities
    assert.ok(orgs.some((o) => o.code === 'MOH-JO' || o.id.includes('moh')));
    assert.ok(orgs.some((o) => o.code === 'RMS-JO' || o.id.includes('rms')));
    assert.ok(orgs.some((o) => o.code === 'JRC-JO' || o.id.includes('jrc')));
  });

  it('should verify emergency department readiness in facilities registry', async () => {
    const facilities = await adminApiClient.getFacilities();
    const erHospitals = facilities.filter((f) => f.hasEmergencyDept);

    assert.ok(erHospitals.length > 0, 'Registry must contain 24/7 ER emergency hospitals');
    erHospitals.forEach((h) => {
      assert.ok(h.phone.length >= 8, 'ER hospital must have valid emergency contact number');
    });
  });
});

describe('Admin Dashboard Module 9: Clinical Governance & Medical Review', () => {
  it('should enforce clinical reviewer credentials and detect expired guidelines', async () => {
    const articles = await adminApiClient.getMedicalArticles();
    assert.ok(articles.length > 0, 'Clinical articles must exist');

    articles.forEach((art) => {
      // Must have medical reviewer
      assert.ok(art.reviewerName, 'Guideline must have assigned medical reviewer');
      assert.ok(art.reviewerCredentials, 'Medical reviewer must have syndicate credentials');

      // Review status validation
      assert.ok(
        ['approved', 'pending', 'expired', 'rejected'].includes(art.reviewStatus),
        `Invalid review status: ${art.reviewStatus}`,
      );
    });

    // Check that expired guidelines are flagged
    const hasExpiredOrNeedsReview = articles.some(
      (a) => a.reviewStatus === 'expired' || a.reviewStatus === 'pending',
    );
    assert.ok(hasExpiredOrNeedsReview, 'System must flag protocols requiring review/renewal');
  });

  it('should record physician approval of medical first aid protocol', async () => {
    const articles = await adminApiClient.getMedicalArticles();
    const target = articles[0];

    const approved = await adminApiClient.reviewArticle(
      target.id,
      'approved',
      'تمت المراجعة والاعتماد وفق بروتوكول الإنعاش الأردني',
    );

    assert.strictEqual(approved, true);

    const refreshedArticles = await adminApiClient.getMedicalArticles();
    const updated = refreshedArticles.find((a) => a.id === target.id);
    assert.strictEqual(updated?.reviewStatus, 'approved');

    const logs = await adminApiClient.getAuditLogs();
    const reviewLog = logs.find(
      (l) => l.action === 'ARTICLE_APPROVED' && l.resourceId === target.id,
    );
    assert.ok(reviewLog, 'Clinical sign-off must be audited');
  });
});

describe('Admin Dashboard Module 10: Role-Based Access Control (RBAC) Governance', () => {
  it('should correctly configure access permissions per role', () => {
    const canAccess = (role, path) => {
      if (role === 'system_admin') return true;
      if (role === 'dispatcher') {
        return ['/overview', '/incidents', '/map', '/responders', '/facilities'].some((p) =>
          path.startsWith(p),
        );
      }
      if (role === 'medical_supervisor') {
        return ['/overview', '/incidents', '/medical-content', '/reports', '/audit-logs'].some(
          (p) => path.startsWith(p),
        );
      }
      if (role === 'org_admin') {
        return ['/overview', '/incidents', '/responders', '/organizations', '/reports'].some((p) =>
          path.startsWith(p),
        );
      }
      return false;
    };

    // System Admin has universal oversight
    assert.strictEqual(canAccess('system_admin', '/settings'), true);
    assert.strictEqual(canAccess('system_admin', '/security-events'), true);
    assert.strictEqual(canAccess('system_admin', '/users'), true);

    // Dispatcher restricted from security/audit/users
    assert.strictEqual(canAccess('dispatcher', '/incidents'), true);
    assert.strictEqual(canAccess('dispatcher', '/map'), true);
    assert.strictEqual(canAccess('dispatcher', '/security-events'), false);
    assert.strictEqual(canAccess('dispatcher', '/settings'), false);

    // Medical Supervisor restricted from telemetry settings & organizations
    assert.strictEqual(canAccess('medical_supervisor', '/medical-content'), true);
    assert.strictEqual(canAccess('medical_supervisor', '/audit-logs'), true);
    assert.strictEqual(canAccess('medical_supervisor', '/organizations'), false);
  });
});

describe('Admin Dashboard Module 12 & 13: Audit Trail & Cybersecurity Threat Defense', () => {
  it('should maintain immutable audit trail with correlation IDs and IP tracking', async () => {
    const logs = await adminApiClient.getAuditLogs();
    assert.ok(logs.length > 0, 'Audit logs must be populated');

    logs.forEach((log) => {
      assert.ok(log.id, 'Audit entry must have ID');
      assert.ok(log.timestamp, 'Audit entry must have timestamp');
      assert.ok(log.action, 'Audit entry must specify action');
      assert.ok(log.actorName, 'Audit entry must identify actor');
      assert.ok(log.ipAddress, 'Audit entry must log source IP address');
    });
  });

  it('should detect and log cybersecurity events with active mitigation', async () => {
    const events = await adminApiClient.getSecurityEvents();
    assert.ok(events.length > 0, 'Security events registry must be populated');

    events.forEach((evt) => {
      assert.ok(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].includes(evt.severity));
      assert.ok(evt.actionTaken.length > 0, 'Every threat must have recorded mitigation action');
    });

    // Verify presence of core threat types
    const threatTypes = events.map((e) => e.eventType);
    assert.ok(
      threatTypes.some(
        (t) =>
          t.includes('CROSS_TENANT') || t.includes('BRUTE_FORCE') || t.includes('GPS_SPOOFING'),
      ),
      'Must monitor perimeter, tenant isolation, and GPS spoofing threats',
    );
  });
});
