USE court_management;

-- 1. Courts
INSERT INTO COURT (court_name, court_type, location)
VALUES
('District Court Indore', 'District Court', 'Indore, Madhya Pradesh'),
('District Court Bhopal', 'District Court', 'Bhopal, Madhya Pradesh');

-- 2. Case types
INSERT INTO CASE_TYPE (type_name, description)
VALUES
('Civil', 'Civil disputes'),
('Criminal', 'Criminal matters'),
('Family', 'Family-related disputes'),
('Commercial', 'Commercial disputes');

-- 3. Users
INSERT INTO USERS
(full_name, email, password_hash, role, phone)
VALUES
('System Admin', 'admin@example.com', 'DEMO_HASH', 'admin', '9000000001'),
('Court Clerk', 'clerk@example.com', 'DEMO_HASH', 'clerk', '9000000002'),
('Judge One', 'judge@example.com', 'DEMO_HASH', 'judge', '9000000003'),
('Lawyer One', 'lawyer@example.com', 'DEMO_HASH', 'lawyer', '9000000004');

-- 4. Courtrooms
INSERT INTO COURTROOM (court_id, room_number, room_name)
VALUES
(1, '101', 'Courtroom One'),
(1, '102', 'Courtroom Two'),
(2, '201', 'Courtroom Three');

-- 5. Judges
INSERT INTO JUDGES (user_id, designation, appointment_date)
VALUES (3, 'District Judge', '2020-01-15');

-- 6. Lawyers
INSERT INTO LAWYERS (user_id, bar_registration_no, specialization)
VALUES (4, 'MP-ADV-001', 'Civil Law');

-- 7. Parties
INSERT INTO PARTIES (party_name, party_type, contact_number, address)
VALUES
('Rahul Sharma', 'individual', '9000000011', 'Indore, MP'),
('Amit Verma', 'individual', '9000000012', 'Indore, MP');
USE court_management;

-- 8. Register a case
INSERT INTO CASES
(case_number, court_id, case_type_id, filed_by,
 title, filing_date, status)
VALUES
('CS-2026-001', 1, 1, 2,
 'Rahul Sharma vs Amit Verma',
 '2026-12-03', 'filed');

-- 9. Connect parties to the case
INSERT INTO CASE_PARTIES
(case_id, party_id, party_role)
VALUES
(1, 1, 'petitioner'),
(1, 2, 'respondent');

-- 10. Assign lawyer to the case
INSERT INTO CASE_LAWYERS
(case_id, lawyer_id, representation_role)
VALUES
(1, 1, 'Petitioner Counsel');

-- 11. Assign judge to the case
INSERT INTO CASE_ASSIGNMENTS
(case_id, judge_id, assigned_date)
VALUES
(1, 1, '2026-12-03');

-- 12. Schedule a hearing
INSERT INTO HEARINGS
(case_id, judge_id, courtroom_id,
 hearing_datetime, hearing_status, hearing_notes)
VALUES
(1, 1, 1, '2026-12-15 11:00:00',
 'scheduled', 'Initial hearing');
 USE court_management;

-- 13. Upload a case document
INSERT INTO DOCUMENTS
(case_id, uploaded_by, document_name, document_type, file_path)
VALUES
(1, 2, 'Petition Document', 'PDF',
 'uploads/cases/CS-2026-001/petition.pdf');

-- 14. Add a court order
INSERT INTO COURT_ORDERS
(case_id, hearing_id, judge_id, order_description, order_date)
VALUES
(1, 1, 1, 'Notice issued to the respondent.',
 '2026-12-15');

-- 15. Record case status history
INSERT INTO CASE_STATUS_HISTORY
(case_id, updated_by, old_status, new_status)
VALUES
(1, 2, NULL, 'filed');

-- 16. Create a notification
INSERT INTO NOTIFICATIONS
(user_id, case_id, message)
VALUES
(4, 1, 'A new hearing has been scheduled for your case.');

-- 17. Record an audit activity
INSERT INTO AUDIT_LOG
(user_id, action, entity_name, record_id)
VALUES
(2, 'CASE_CREATED', 'CASES', 1);
