# MED-RESCUE Controlled Pilot Test Scenarios: Jordan

**Document ID**: `MED-PILOT-SCN-003`  
**Version**: 1.0.0  
**Jurisdiction**: Hashemite Kingdom of Jordan  
**Scope**: End-to-End Field Validation Scenarios across Pilot Modes A, B, and C Prerequisites

---

## 1. Test Execution Framework & Safety Ground Rules

Every test scenario in this document must strictly adhere to the following operational boundaries:

1. **Synthetic Data Mandate**: All incidents, dispatch tickets, responder locations, and incident notes must use pre-approved synthetic test payloads.
2. **Prominent Visual Differentiation**: All simulation screens, printouts, and volunteer vests must prominently display **"MED-RESCUE PILOT EXERCISE - NO REAL DISPATCH"**.
3. **No 911 Disruption**: No scenario will ever send automated network packets, simulated audio, or emergency requests to the live Jordan Civil Defense Directorate (CDD / 911) network.
4. **Immediate Cease-Work Condition**: If an actual medical emergency occurs within sight or hearing of a test location, the test scenario is **instantly aborted**, and the safety supervisor dials 911 immediately.

---

## 2. Mode A: Public Facility Directory & First-Aid Guidance Scenarios

### Scenario TS-A01: Citizen Urgent Facility Search by Specialized Capability

- **Mode**: Mode A (Public Access)
- **Participant**: Enrolled Citizen Tester
- **Location**: Zahran District, Amman
- **Objective**: Validate that a citizen can find the nearest facility with specialized pediatric emergency capabilities within 3 taps and under 15 seconds.
- **Pre-conditions**:
  - Citizen mobile app installed and enrolled in Pilot Mode A.
  - Location permissions granted (GPS active).
- **Execution Steps**:
  1. Open MED-RESCUE Citizen app on mobile device.
  2. Tap "Emergency Facilities" on the home dashboard.
  3. Apply filter: "Pediatric Emergency / ICU".
  4. Review list sorted by geospatial distance.
  5. Select the top result (Jordan University Hospital or Specialty Hospital).
  6. Tap "Verify Emergency Contact" and tap "Navigate via Maps".
- **Expected Result**:
  - The app displays the nearest facility possessing certified pediatric emergency capability within $< 500\text{ms}$.
  - Distance, travel time estimate, operating status (Open 24/7), and emergency phone are clearly visible in Arabic.
  - Prominent "Call 911" button remains fixed at the bottom of the viewport at all times.
- **Safety Boundary**: The app must display a clear prompt: _"In life-threatening emergencies, immediately dial 911 before traveling."_
- **Pass Criteria**: Navigation launched; contact number matches verified MoH facility database.

---

### Scenario TS-A02: Weekend Night On-Call (_Munawib_) Pharmacy Discovery

- **Mode**: Mode A (Public Access)
- **Participant**: Enrolled Citizen Tester
- **Location**: University District, Irbid (Simulated Time: Friday 23:30)
- **Objective**: Verify that citizens can locate verified on-call pharmacies during hours when standard pharmacies are closed.
- **Pre-conditions**:
  - System synchronized with Jordan Pharmacists Association (JPA) weekly on-call roster.
- **Execution Steps**:
  1. Launch app; select "Pharmacies".
  2. Toggle filter to "On-Call / Open Now (_صيدلية مناوبة_)".
  3. Inspect details of the top 3 closest pharmacies.
  4. Tap the call button to verify phone connection.
- **Expected Result**:
  - Only pharmacies verified to have on-call night permits by JPA appear in the results.
  - Pharmacy card includes explicit notice: _"Dispensing prescription medication requires a valid physician prescription."_
- **Safety Boundary**: Zero suggestions of drug dosages, medication substitutions, or automated pharmaceutical advice.
- **Pass Criteria**: Phone call successfully initiates to verified on-call pharmacy desk.

---

### Scenario TS-A03: Severe Bleeding First-Aid Guide Access in Offline Mode

- **Mode**: Mode A (Public Access)
- **Participant**: Enrolled Citizen Tester
- **Location**: Basement corridor, Al-Bashir Hospital (Simulated zero cellular/Wi-Fi signal)
- **Objective**: Verify that life-saving first-aid guidance remains fully accessible when data connectivity is completely severed.
- **Pre-conditions**:
  - App installed with cached MoH-certified first-aid bundle.
  - Device placed in Airplane Mode (No Wi-Fi, No Cellular Data).
- **Execution Steps**:
  1. Disconnect network on mobile device.
  2. Open MED-RESCUE app.
  3. Navigate to "First-Aid Guidance" -> "Severe Hemorrhage / Arterial Bleeding".
  4. Step through interactive illustrations (direct pressure, wound packing, tourniquet principles).
- **Expected Result**:
  - Guide opens instantaneously ($< 200\text{ms}$) with zero network spinner or timeout errors.
  - Arabic typography is crystal-clear; high-contrast diagrams render properly from local device storage.
  - Prominent banner warns: _"Always direct someone to call 911 while applying pressure."_
- **Safety Boundary**: No complex medical jargon; instructions strictly match MoH and JRCS standardized protocols.
- **Pass Criteria**: Full guide read and all steps navigated without network connectivity.

---

### Scenario TS-A04: Persistent Single-Tap 911 Escalation

- **Mode**: Mode A & Mode B
- **Participant**: Usability Evaluator
- **Location**: All pilot zones
- **Objective**: Confirm that the user can initiate a voice call to Jordan National Emergency (911) from any screen in the application within 1 single tap.
- **Execution Steps**:
  1. Navigate to: Home Screen, Facility Detail Screen, First-Aid Detail Screen, Simulation Status Screen, and Profile Screen.
  2. On each screen, tap the floating high-contrast red "911" emergency action button.
  3. Confirm system dialer opens with `911` pre-populated.
- **Expected Result**:
  - System phone dialer opens immediately on every screen without secondary modal confirmation dialogs.
- **Safety Boundary**: The app must not auto-dial without native OS dialer confirmation, adhering to Android and iOS platform safety policies.
- **Pass Criteria**: 100% of screens provide single-tap 911 dialer launch.

---

## 3. Mode B: Controlled Simulated Emergency Operations Scenarios

### Scenario TS-B01: Authorized Responder Duty Session & Geolocation Tracking

- **Mode**: Mode B (Closed Volunteer Cohort)
- **Participant**: Certified Volunteer Responder (Jordan Red Crescent Society)
- **Location**: JRCS Staging Center, Jabal Al-Weibdeh, Amman
- **Objective**: Verify that responder location is tracked _only_ when on active duty, with explicit consent, and shuts down cleanly when off-duty.
- **Pre-conditions**:
  - Responder logged into verified responder app with role `RESPONDER`.
  - Assigned to 14:00 - 18:00 simulation shift.
- **Execution Steps**:
  1. Open Responder App at 13:55.
  2. Observe prompt: _"Start Authorized Simulation Duty Session?"_
  3. Review GPS tracking consent notice; tap "Accept & Begin Duty".
  4. Perform field walk around Jabal Al-Weibdeh staging area.
  5. Check Supervisor Dashboard for responder marker update.
  6. Tap "End Duty Session" at 18:00.
  7. Continue walking for 10 minutes.
- **Expected Result**:
  - During active duty, coordinates transmit every 30 seconds to the supervisor map with valid timestamps.
  - Stale coordinate indicator triggers if no update is received for $> 90\text{ seconds}$.
  - Upon ending duty, tracking terminates immediately; supervisor map updates marker to `OFFLINE`.
  - No further coordinates sent after session termination.
- **Safety Boundary**: Background location tracking is strictly forbidden outside active, logged duty sessions.
- **Pass Criteria**: Zero location pings recorded in backend audit logs after "End Duty" timestamp.

---

### Scenario TS-B02: Synthetic Incident Broadcast, Proximity Assignment & Staging Run

- **Mode**: Mode B (Closed Cohort)
- **Participants**: Dispatch Supervisor, 2 Staged Volunteer Responders
- **Location**: Designated Simulation Zone (King Hussein Medical City Campus area / Abdali Mall outdoor plaza)
- **Objective**: Test end-to-end notification delivery, responder acceptance, and proximity-based dispatch under controlled drill conditions.
- **Pre-conditions**:
  - Both responders checked in and marked `AVAILABLE_FOR_SIMULATION`.
  - Supervisor authenticated to Internal Operations Dashboard.
- **Execution Steps**:
  1. Supervisor creates synthetic incident: `[SIMULATED DRILL] - Simulated Anaphylaxis at Plaza Cafe`.
  2. System queries nearest available responders within $1.5\text{ km}$ radius.
  3. Responder A ($400\text{m}$ away) and Responder B ($1.2\text{km}$ away) receive push notification: `[PILOT EXERCISE: Respond to Simulated Incident #SIM-409]`.
  4. Responder A accepts within 20 seconds.
  5. System sends assignment confirmation to Responder A and revokes broadcast from Responder B.
  6. Responder A walks along marked pedestrian path to simulation mannequin.
  7. Responder A updates status: `ARRIVED_ON_SCENE` -> `SIMULATION_COMPLETED`.
- **Expected Result**:
  - Notification delivered within $< 1.5\text{ seconds}$.
  - Incident marked with bright orange `[SIMULATED INCIDENT]` watermark on all interfaces.
  - Audit log records every state transition with milliseconds precision.
- **Safety Boundary**: Responders must follow standard traffic and pedestrian laws; no vehicle speeding or emergency siren use is permitted.
- **Pass Criteria**: End-to-end workflow completed without error or false dispatch to CDD.

---

### Scenario TS-B03: Simulation Abort on Real-World Emergency Discovery (Safety Red Line)

- **Mode**: Mode B (Closed Cohort)
- **Participants**: Field Safety Controller, Volunteer Responder, CDD Observer
- **Location**: Pilot Zone 1, Amman
- **Objective**: Validate the safety protocol when an actual citizen medical emergency is observed in the vicinity of a pilot drill.
- **Pre-conditions**:
  - Mode B simulation drill actively underway.
- **Execution Steps**:
  1. Field Safety Controller issues safety call: _"REAL EMERGENCY - CODE RED"_ (simulating an unexpected real accident on adjacent road).
  2. Volunteer Responder taps "ABORT DRILL - REAL EMERGENCY" in the mobile app.
  3. Field Controller dials CDD 911 via dedicated priority line.
  4. Mobile app immediately clears simulation incident and displays direct 911 dialer and first-aid guide.
- **Expected Result**:
  - Simulation terminates across all responder handsets in the zone within $< 3\text{ seconds}$.
  - Responders transition to bystander assistance roles under direct command of arriving CDD paramedics.
  - Formal incident record logged in MED-RESCUE with timestamp and reason for drill abortion.
- **Safety Boundary**: Absolute priority of real-world patient care over any software test.
- **Pass Criteria**: Instantaneous drill abortion; immediate CDD notification.

---

### Scenario TS-B04: Admin Console Emergency Kill-Switch Activation

- **Mode**: Mode B
- **Participant**: Technical Operations Lead
- **Location**: Pilot Operations Center, Amman
- **Objective**: Verify that the technical kill-switch instantly disables all simulation broadcasts and locks the platform to Mode A (Read-only Directory) within 5 seconds.
- **Execution Steps**:
  1. Trigger 5 active concurrent simulation incidents across the pilot zone.
  2. In the Admin Operations Dashboard (`/admin/safety-controls`), engage the "MASTER SIMULATION KILL-SWITCH".
  3. Enter dual-custody authorization PIN and confirm.
- **Expected Result**:
  - All active WebSocket dispatch channels severed immediately.
  - Mobile client apps receive global broadcast: `SIMULATION_PAUSED_BY_ADMIN`.
  - Mobile apps automatically lock to Mode A (Directory and First-Aid only).
  - System alerts sent to PagerDuty and Pilot Management Slack.
- **Pass Criteria**: All dispatch capabilities suspended within $< 5\text{ seconds}$ of kill-switch confirmation.

---

## 4. Mode C: Operational Shadowing Prerequisites Scenarios

### Scenario TS-C01: Parallel Shadow Logging (Zero Dispatch Action)

- **Mode**: Mode C (Prerequisite Testing Only)
- **Participants**: CDD Liaison Officer, Senior Medical Dispatcher
- **Location**: CDD Operations Liaison Room, Amman
- **Objective**: Test system ability to ingest and structure incident telematics in parallel with traditional 911 CAD without emitting any return dispatch signals.
- **Pre-conditions**:
  - Read-only staging feed established under CDD supervision.
  - Signed authorization decree from CDD Director of Communications.
- **Execution Steps**:
  1. CDD receives an anonymized test call on training line.
  2. Dispatcher enters incident telematics into shadow interface.
  3. System evaluates nearest theoretical hospital trauma capability.
  4. System records proposed routing in shadow audit table.
- **Expected Result**:
  - Proposed hospital routing logged in $< 200\text{ms}$.
  - Zero automated notifications or external network calls dispatched.
  - Audit log verifies that no live responder or ambulance unit was altered.
- **Pass Criteria**: 100% silent shadow operation verified by CDD Technical Liaison.
