USE court_management;
SELECT DATABASE();

DESCRIBE COURT;
DESCRIBE case_type;
DESCRIBE users;
SHOW tables;

SHOW CREATE TABLE courtroom;
SELECT COUNT(*) AS total_tables
FROM information_schema.TABLES
WHERE table_schema = 'court_management';

SHOW CREATE TABLE case_parties;
show create table case_lawyers;
SHOW CREATE TABLE hearings;