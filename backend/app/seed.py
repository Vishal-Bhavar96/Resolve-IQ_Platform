import os
import datetime
from app.core.database import engine, SessionLocal, Base
from app.core.security import get_password_hash
from app.services.sanitizer import mask_sensitive_data
from app.models.domain import (
    User, Project, Application, Service, SLAPolicy, Incident,
    IncidentAttachment, IncidentComment, IncidentTimeline,
    RecentChange, KnowledgeBaseItem, AuditLog
)

def seed_database():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # 1. Create SLAPolicies
        if db.query(SLAPolicy).count() == 0:
            db.add_all([
                SLAPolicy(name="Critical SLA", severity="CRITICAL", response_minutes=15, resolution_hours=4),
                SLAPolicy(name="High SLA", severity="HIGH", response_minutes=60, resolution_hours=8),
                SLAPolicy(name="Medium SLA", severity="MEDIUM", response_minutes=240, resolution_hours=48),
                SLAPolicy(name="Low SLA", severity="LOW", response_minutes=1440, resolution_hours=120)
            ])
            db.commit()

        # 2. Create Seed Users
        users = {}
        if db.query(User).count() == 0:
            seed_user_data = [
                ("client@company.com", "Client123!", "Alice Client", "CLIENT", "Operations"),
                ("admin@resolveiq.io", "Admin123!", "Bob Admin", "ADMIN", "SRE"),
                ("developer@resolveiq.io", "Dev123!", "Charlie Developer", "DEVELOPER", "Backend Engineering"),
                ("qa@resolveiq.io", "QA123!", "Diana QA", "QA_ENGINEER", "Quality Assurance"),
                ("sysadmin@resolveiq.io", "SysAdmin123!", "Eve SysAdmin", "SYSTEM_ADMIN", "DevOps")
            ]
            for email, pwd, name, role, dept in seed_user_data:
                u = User(
                    email=email,
                    password_hash=get_password_hash(pwd),
                    full_name=name,
                    role=role,
                    department=dept
                )
                db.add(u)
                db.commit()
                db.refresh(u)
                users[role] = u

        else:
            for u in db.query(User).all():
                users[u.role] = u

        # 3. Create Demo Project, Application, Service
        if db.query(Project).count() == 0:
            project = Project(name="E-Commerce Platform", key="ECOM", description="Core digital commerce suite")
            db.add(project)
            db.commit()

            app_item = Application(project_id=project.id, name="Checkout & Payments", repository_url="https://github.com/enterprise/ecom-checkout")
            db.add(app_item)
            db.commit()

            service = Service(application_id=app_item.id, name="Payment API", category="Backend API")
            db.add(service)
            db.commit()

        # 4. Create Historical Recent Commit
        if db.query(RecentChange).count() == 0:
            commit = RecentChange(
                service_name="Payment API",
                commit_hash="a82f91b",
                author="Charlie Developer",
                message="Update database connection pool parameters",
                changed_files=["payment/service.py", "config/database.py"],
                diff_snippet="- pool_size = 50\n+ pool_size = 10",
                deployed_at=datetime.datetime.utcnow() - datetime.timedelta(minutes=25)
            )
            db.add(commit)
            db.commit()

        # 5. Create Historical Knowledge Base Item (INC-842)
        if db.query(KnowledgeBaseItem).count() == 0:
            kb_item = KnowledgeBaseItem(
                incident_number="INC-842",
                title="Payment API database pool exhaustion under peak load",
                category="API Failure",
                symptoms="HTTP 500 responses on /api/v1/checkout during promo event.",
                root_cause="Database connection pool size was set too low (10 connections), exhausting available connections.",
                resolution="Increased DB pool_size to 50, added max_overflow=20 and connection recycle.",
                code_patch="engine = create_engine(DB_URI, pool_size=50, max_overflow=20)",
                affected_service="Payment API",
                resolution_time_minutes=45
            )
            db.add(kb_item)
            db.commit()

        # 6. Create INC-1001 Demo Incident
        if db.query(Incident).filter(Incident.incident_number == "INC-1001").count() == 0:
            inc_time = datetime.datetime.utcnow() - datetime.timedelta(minutes=30)
            inc1001 = Incident(
                incident_number="INC-1001",
                title="Payment API Failure",
                description="Customers cannot complete payment after the latest deployment. Checkout endpoint returns HTTP 500 error consistently.",
                environment="Production",
                category="API Failure",
                severity="CRITICAL",
                priority="P1",
                status="NEW",
                affected_url="https://checkout.store.com/pay",
                api_endpoint="/api/v1/checkout",
                error_message="sqlalchemy.exc.TimeoutError: QueuePool limit of size 10 overflow 0 reached, connection timed out, timeout 30",
                expected_behaviour="Payment succeeds and returns transaction status CONFIRMED within 200ms.",
                actual_behaviour="Payment spins for 30 seconds and fails with HTTP 500 Server Error.",
                steps_to_reproduce="1. Add item to cart\n2. Click Checkout\n3. Enter payment details and click Pay Now\n4. Error occurs after 30 seconds",
                app_version="v2.14.0",
                deployment_version="deploy-20260812-01",
                browser="Chrome 127.0",
                os="Windows 11",
                first_observed_at=inc_time,
                reported_by_id=users.get("CLIENT", list(users.values())[0]).id,
                created_at=inc_time,
                updated_at=inc_time
            )
            db.add(inc1001)
            db.commit()
            db.refresh(inc1001)

            # Add Timeline Event
            db.add(IncidentTimeline(
                incident_id=inc1001.id,
                event_type="INCIDENT_CREATED",
                description="Incident INC-1001 created by Alice Client",
                actor_id=inc1001.reported_by_id,
                timestamp=inc_time
            ))

            # Add Attachments (error.log & stack_trace.txt)
            raw_log = (
                "2026-08-12 10:30:01 [INFO] [req-9841] Incoming POST /api/v1/checkout\n"
                "2026-08-12 10:30:01 [INFO] [req-9841] DB_PASSWORD: Secret123Password! (API_KEY: ak_live_9988776655)\n"
                "2026-08-12 10:30:31 [ERROR] [req-9841] Database connection timeout: Pool limit of size 10 overflow 0 reached\n"
                "2026-08-12 10:30:31 [ERROR] [req-9841] Database connection timeout: Pool limit of size 10 overflow 0 reached (Repeated 250 times)\n"
                "2026-08-12 10:30:32 [CRITICAL] [req-9841] Process payment failed with status 500"
            )
            masked_log, _ = mask_sensitive_data(raw_log)

            db.add(IncidentAttachment(
                incident_id=inc1001.id,
                file_name="error.log",
                file_path="./uploads/INC-1001_error.log",
                file_type="text/plain",
                file_size=len(raw_log),
                masked_content=masked_log,
                has_secrets_masked=True,
                uploaded_by_id=inc1001.reported_by_id,
                created_at=inc_time
            ))

            raw_stack = (
                'Traceback (most recent call last):\n'
                '  File "payment/router.py", line 45, in checkout_route\n'
                '    result = process_payment(payment_request)\n'
                '  File "payment/service.py", line 142, in process_payment\n'
                '    db = get_db_connection()\n'
                '  File "payment/service.py", line 135, in get_db_connection\n'
                '    return engine.connect()\n'
                'sqlalchemy.exc.TimeoutError: QueuePool limit of size 10 overflow 0 reached, connection timed out'
            )

            db.add(IncidentAttachment(
                incident_id=inc1001.id,
                file_name="stack_trace.txt",
                file_path="./uploads/INC-1001_stack_trace.txt",
                file_type="text/plain",
                file_size=len(raw_stack),
                masked_content=raw_stack,
                has_secrets_masked=False,
                uploaded_by_id=inc1001.reported_by_id,
                created_at=inc_time
            ))

            db.commit()

        print("Database successfully seeded with realistic enterprise data!")

    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
