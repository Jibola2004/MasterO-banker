# User Roles and Permissions

## 1. Role Definitions
* **Superuser:** Immutable root user. Can promote/demote Admins.
* **Admin:** Manages HODs, Teachers, Subjects, Topics, and Subtopics.
* **HOD:** Manages approvals and flags for their assigned subjects.
* **Teacher:** Authors questions and submits them for approval within assigned subjects.

## 2. Access Control Matrix

| Feature | Superuser | Admin | HOD | Teacher |
|---|---|---|---|---|
| Assign Admins | Full Access | No Access | No Access | No Access |
| Manage Users & Roles | Full Access | Full Access | No Access | No Access |
| Manage Taxonomy | Full Access | Full Access | Read Only | Read Only |
| Author Questions | All Subjects | All Subjects | Assigned Only | Assigned Only |
| Approve/Reject | All Subjects | All Subjects | Assigned Only | No Access |
| Flag for Review | All Subjects | All Subjects | Assigned Only | Assigned Only |
| View Audit Logs | All Subjects | All Subjects | Assigned Only | Own Q's Only |
| Hard Delete (Wipe) | Full Access | No Access | No Access | No Access |