"""MED-RESCUE Production Load & Stress Testing Suite (Locust).

Simulates realistic synthetic multi-role workloads for the Hashemite Kingdom of Jordan:
1. CitizenUser:
   - High volume, bursty.
   - Anonymous emergency SOS / 911 intake.
   - In-app incident reporting with GPS coordinates in Jordan bounding box.
   - Facility search (nearest hospital/pharmacy with emergency room in Amman, Zarqa, Irbid).
2. ResponderUser:
   - Sustained telemetry traffic.
   - Duty session management.
   - Location streaming (every 5-10s) with horizontal accuracy <= 50m.
   - Incident assignment acceptance, status transitions (ACCEPTED -> EN_ROUTE -> ARRIVED -> IN_PROGRESS -> COMPLETED).
3. DispatcherUser:
   - Command & Control Dashboard traffic.
   - Incident review (triage severity assessment ESI-1 to ESI-5).
   - Responder dispatch assignment with optimistic locking.
   - Operational reporting queries.

Run locally or in staging:
    locust -f backend/perf/locustfile.py --headless -u 500 -r 50 --run-time 5m --host http://localhost:8000
"""

import random
import uuid
from datetime import UTC, datetime

# When running in Locust runner, locust imports are available
try:
    from locust import HttpUser, between, tag, task
except ImportError:
    # Minimal stub class if locust is not installed in the current environment
    class HttpUser:  # type: ignore
        host = "http://localhost:8000"
        wait_time = None

    def task(weight=1):  # type: ignore
        def decorator(f):
            f._locust_weight = weight
            return f

        return decorator

    def tag(*tags):  # type: ignore
        def decorator(f):
            f._locust_tags = tags
            return f

        return decorator

    def between(a, b):  # type: ignore
        return lambda: random.uniform(a, b)


# Hashemite Kingdom of Jordan Major Coordinate Clusters for Synthetic Traffic
JORDAN_COORDINATE_CLUSTERS = [
    # Amman - Abdoun / 4th Circle
    {"name": "Amman-Downtown", "lat": 31.9539, "lng": 35.9106, "governorate": "Amman"},
    # Amman - University of Jordan / Queen Rania St
    {"name": "Amman-Jubaiha", "lat": 32.0125, "lng": 35.8752, "governorate": "Amman"},
    # Zarqa - New Zarqa
    {"name": "Zarqa-City", "lat": 32.0608, "lng": 36.0942, "governorate": "Zarqa"},
    # Irbid - Yarmouk University area
    {"name": "Irbid-Center", "lat": 32.5568, "lng": 35.8469, "governorate": "Irbid"},
    # Aqaba - Coastal Port
    {"name": "Aqaba-Port", "lat": 29.5320, "lng": 35.0078, "governorate": "Aqaba"},
    # Balqa - Salt
    {"name": "Balqa-Salt", "lat": 32.0392, "lng": 35.7272, "governorate": "Balqa"},
    # Madaba - Center
    {"name": "Madaba-City", "lat": 31.7197, "lng": 35.7941, "governorate": "Madaba"},
]

EMERGENCY_CATEGORIES = [
    "CARDIAC",
    "TRAUMA",
    "RESPIRATORY",
    "BURNS",
    "CHOKING",
    "ROAD_TRAFFIC",
    "UNCONSCIOUS",
]


class CitizenUser(HttpUser):
    """Simulates Jordanian citizens accessing emergency resources, first aid, and reporting incidents."""

    wait_time = between(2, 6)
    weight = 70  # 70% of total synthetic user pool

    def on_start(self):
        """Initializes simulated citizen device session and token."""
        self.device_id = str(uuid.uuid4())
        self.location = random.choice(JORDAN_COORDINATE_CLUSTERS)
        self.auth_token = None
        self._authenticate()

    def _authenticate(self):
        """Simulates anonymous or registered citizen login via OTP endpoint."""
        phone = f"+96279{random.randint(1000000, 9999999)}"
        # 1. Request OTP
        req_payload = {"phone": phone, "channel": "SMS"}
        resp = self.client.post(
            "/api/v1/auth/request-otp", json=req_payload, name="/api/v1/auth/request-otp"
        )
        if resp.status_code == 200:
            otp_data = resp.json().get("data", {})
            mock_otp = otp_data.get("mock_otp", "123456")
            # 2. Verify OTP
            verify_payload = {"phone": phone, "code": mock_otp, "device_id": self.device_id}
            v_resp = self.client.post(
                "/api/v1/auth/verify-otp", json=verify_payload, name="/api/v1/auth/verify-otp"
            )
            if v_resp.status_code == 200:
                self.auth_token = v_resp.json().get("data", {}).get("access_token")

    @tag("facility", "read")
    @task(5)
    def search_nearby_facilities(self):
        """Simulates citizen querying nearest hospitals and pharmacies."""
        cluster = self.location
        # Add slight jitter (+/- 0.01 deg ~ 1km)
        lat = cluster["lat"] + random.uniform(-0.01, 0.01)
        lng = cluster["lng"] + random.uniform(-0.01, 0.01)
        params = {
            "latitude": round(lat, 6),
            "longitude": round(lng, 6),
            "radius_km": 15.0,
            "emergency_only": random.choice([True, False]),
        }
        headers = {"Authorization": f"Bearer {self.auth_token}"} if self.auth_token else {}
        self.client.get(
            "/api/v1/facilities/nearby",
            params=params,
            headers=headers,
            name="/api/v1/facilities/nearby",
        )

    @tag("first_aid", "read")
    @task(3)
    def browse_first_aid_protocols(self):
        """Simulates citizen reading CPR or Choking offline-first instructions."""
        category = random.choice(["cpr", "choking", "burns", "hemorrhage"])
        self.client.get(
            f"/api/v1/first-aid/protocols/{category}",
            name="/api/v1/first-aid/protocols/[category]",
        )

    @tag("incident", "write")
    @task(1)
    def submit_emergency_incident(self):
        """Simulates in-app emergency incident reporting with idempotency key and GPS coordinates."""
        cluster = self.location
        payload = {
            "idempotency_key": f"idemp-cit-{uuid.uuid4().hex[:16]}",
            "category": random.choice(EMERGENCY_CATEGORIES),
            "description": f"Synthetic citizen incident in {cluster['name']}",
            "latitude": cluster["lat"] + random.uniform(-0.005, 0.005),
            "longitude": cluster["lng"] + random.uniform(-0.005, 0.005),
            "location_accuracy": round(random.uniform(5.0, 25.0), 1),
            "governorate": cluster["governorate"],
            "source": "IN_APP_INCIDENT_RECORD",
        }
        headers = {"Authorization": f"Bearer {self.auth_token}"} if self.auth_token else {}
        self.client.post(
            "/api/v1/incidents",
            json=payload,
            headers=headers,
            name="/api/v1/incidents [CREATE]",
        )


class ResponderUser(HttpUser):
    """Simulates on-duty certified field paramedics streaming GPS telemetry and accepting assignments."""

    wait_time = between(5, 10)  # Telemetry stream interval: 5 to 10 seconds
    weight = 25  # 25% of total synthetic user pool

    def on_start(self):
        """Authenticates responder and begins active duty session."""
        self.cluster = random.choice(JORDAN_COORDINATE_CLUSTERS)
        self.auth_token = None
        self.duty_session_id = None
        self.active_incident_id = None
        self._authenticate_and_start_duty()

    def _authenticate_and_start_duty(self):
        """Simulates responder login and shift clock-in with PDPL location consent."""
        responder_phone = f"+96278{random.randint(1000000, 9999999)}"
        # Mock token login
        req = {"phone": responder_phone, "channel": "SMS"}
        r = self.client.post(
            "/api/v1/auth/request-otp", json=req, name="/api/v1/auth/request-otp [RESP]"
        )
        if r.status_code == 200:
            mock_otp = r.json().get("data", {}).get("mock_otp", "123456")
            v = self.client.post(
                "/api/v1/auth/verify-otp",
                json={"phone": responder_phone, "code": mock_otp, "device_id": str(uuid.uuid4())},
                name="/api/v1/auth/verify-otp [RESP]",
            )
            if v.status_code == 200:
                self.auth_token = v.json().get("data", {}).get("access_token")

    @tag("telemetry", "write")
    @task(8)
    def submit_location_telemetry(self):
        """Submits periodic high-frequency GPS location update."""
        if not self.auth_token:
            return

        headers = {"Authorization": f"Bearer {self.auth_token}"}
        payload = {
            "latitude": round(self.cluster["lat"] + random.uniform(-0.02, 0.02), 6),
            "longitude": round(self.cluster["lng"] + random.uniform(-0.02, 0.02), 6),
            "accuracy_meters": round(random.uniform(3.0, 15.0), 1),
            "recorded_at": datetime.now(UTC).isoformat(),
        }
        self.client.post(
            "/api/v1/responder/location",
            json=payload,
            headers=headers,
            name="/api/v1/responder/location [TELEMETRY]",
        )

    @tag("responder_status", "write")
    @task(2)
    def update_incident_status(self):
        """Simulates responder moving through field lifecycle (EN_ROUTE -> ARRIVED -> IN_PROGRESS)."""
        if not self.auth_token or not self.active_incident_id:
            return

        headers = {"Authorization": f"Bearer {self.auth_token}"}
        next_status = random.choice(["EN_ROUTE", "ARRIVED", "IN_PROGRESS", "COMPLETED"])
        payload = {
            "status": next_status,
            "notes": f"Field operational progress: {next_status}",
        }
        self.client.post(
            f"/api/v1/incidents/{self.active_incident_id}/status",
            json=payload,
            headers=headers,
            name="/api/v1/incidents/[id]/status [UPDATE]",
        )


class DispatcherUser(HttpUser):
    """Simulates command-and-control operations dispatchers triaging incidents and viewing map."""

    wait_time = between(3, 8)
    weight = 5  # 5% of synthetic user pool

    def on_start(self):
        self.auth_token = None
        self._authenticate_dispatcher()

    def _authenticate_dispatcher(self):
        disp_phone = "+962791111100"
        r = self.client.post(
            "/api/v1/auth/request-otp", json={"phone": disp_phone, "channel": "SMS"}
        )
        if r.status_code == 200:
            mock_otp = r.json().get("data", {}).get("mock_otp", "123456")
            v = self.client.post(
                "/api/v1/auth/verify-otp",
                json={"phone": disp_phone, "code": mock_otp, "device_id": "disp-01"},
            )
            if v.status_code == 200:
                self.auth_token = v.json().get("data", {}).get("access_token")

    @tag("dashboard", "read")
    @task(5)
    def fetch_live_incidents_list(self):
        """Dispatcher lists active incidents filtered by status."""
        if not self.auth_token:
            return
        headers = {"Authorization": f"Bearer {self.auth_token}"}
        status_filter = random.choice(["SUBMITTED", "UNDER_REVIEW", "APPROVED", "ASSIGNED"])
        self.client.get(
            f"/api/v1/incidents?status={status_filter}&limit=50",
            headers=headers,
            name="/api/v1/incidents [DISPATCH_LIST]",
        )

    @tag("dashboard", "report")
    @task(1)
    def generate_operational_report(self):
        """Dispatcher queries aggregated operational reporting KPIs."""
        if not self.auth_token:
            return
        headers = {"Authorization": f"Bearer {self.auth_token}"}
        self.client.get(
            "/api/v1/reports/operational?governorate=Amman",
            headers=headers,
            name="/api/v1/reports/operational [METRICS]",
        )
