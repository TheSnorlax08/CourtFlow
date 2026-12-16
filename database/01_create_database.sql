CREATE DATABASE IF NOT EXISTS court_management;
    USE court_management;
    SELECT DATABASE();
    USE court_management;
    CREATE TABLE COURT(
        court_id INT AUTO_INCREMENT PRIMARY KEY,
        court_name VARCHAR(150) NOT NULL,
        court_type VARCHAR(100),
        location VARCHAR(255)
    );
    DESCRIBE COURT;
    CREATE TABLE CASE_TYPE(
        case_type_id INT AUTO_INCREMENT PRIMARY KEY,
        type_name VARCHAR(100) NOT NULL UNIQUE,
        description text
    );
    DESCRIBE CASE_TYPE;
    CREATE TABLE USERS(
        user_id INT AUTO_INCREMENT PRIMARY KEY,
        full_name VARCHAR(150) NOT NULL,
        email VARCHAR(150) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,

        role ENUM(
            'admin',
            'clerk',
            'judge',
            'lawyer'
        ) NOT NULL,
        
        phone VARCHAR(15),
        is_active BOOLEAN DEFAULT TRUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE COURTROOM (
        courtroom_id INT AUTO_INCREMENT PRIMARY KEY,
        court_id INT NOT NULL,
        room_number varchar(30) NOT NULL,
        room_name VARCHAR(100),

        UNIQUE(court_id , room_number),

        Foreign Key (court_id)
        REFERENCES COURT(court_id)
    );

    CREATE TABLE JUDGES (
        judge_id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL UNIQUE,
        designation VARCHAR(100),
        appointment_date DATE,

        Foreign Key (user_id) REFERENCES USERS(user_id)
    );
    CREATE TABLE LAWYERS (
        lawyer_id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL UNIQUE,
        bar_registration_no VARCHAR(100) NOT NULL UNIQUE,
        specialization VARCHAR(150),

        Foreign Key (user_id) REFERENCES USERS(user_id)
    );
    CREATE TABLE PARTIES (
        party_id INT AUTO_INCREMENT PRIMARY KEY,
        party_name varchar(150) NOT NULL,

        party_type ENUM(
            'individual',
            'organization'
        ),
        contact_number VARCHAR(15),
        address text
    );
    CREATE TABLE IF NOT EXISTS CASES (
    case_id INT AUTO_INCREMENT PRIMARY KEY,
    case_number VARCHAR(50) NOT NULL UNIQUE,

    court_id INT NOT NULL,
    case_type_id INT NOT NULL,
    filed_by INT NOT NULL,

    title VARCHAR(255) NOT NULL,
    filing_date DATE NOT NULL,

    status ENUM(
        'draft',
        'filed',
        'under_review',
        'pending',
        'hearing_scheduled',
        'hearing_completed',
        'on_hold',
        'disposed',
        'closed',
        'reopened'
    ) DEFAULT 'draft',

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (court_id)
        REFERENCES COURT(court_id),

    FOREIGN KEY (case_type_id)
        REFERENCES CASE_TYPE(case_type_id),

    FOREIGN KEY (filed_by)
        REFERENCES USERS(user_id)
);
CREATE TABLE IF NOT EXISTS CASE_PARTIES (
    case_party_id INT AUTO_INCREMENT PRIMARY KEY,

    case_id INT NOT NULL,
    party_id INT NOT NULL,
    party_role ENUM(
        'petitioner',
        'respondent',
        'appellant',
        'other'
    )NOT NULL,
    UNIQUE (case_id , party_id ,party_role),

    Foreign Key (case_id) REFERENCES CASES(case_id),
    Foreign Key (party_id) REFERENCES PARTIES(party_id)
);

CREATE Table IF NOT EXISTS CASE_LAWYERS(
    case_lawyer_id INT AUTO_INCREMENT PRIMARY KEY,
    case_id INT NOT NULL,
    lawyer_id INT NOT NULL,

    representation_role VARCHAR(100) NOT NULL,

    UNIQUE(case_id, lawyer_id , representation_role),

    Foreign Key (case_id) REFERENCES CASES(case_id),
    Foreign Key (lawyer_id) REFERENCES LAWYERS(lawyer_id)
);

create table IF NOT EXISTS CASE_ASSIGNMENTS(
    assignment_id INT AUTO_INCREMENT PRIMARY KEY,

    case_id INT NOT NULL,
    judge_id INT NOT NULL,

    assigned_date DATE NOT NULL,
    end_date DATE,

    Foreign Key (case_id) REFERENCES cases(case_id),
    Foreign Key (judge_id) REFERENCES JUDGES(judge_id),

    CHECK(
        end_date IS NULL
        OR end_date >= assigned_date
    )

);
create TABLE HEARINGS (
    hearing_id INT AUTO_INCREMENT PRIMARY KEY ,

    case_id INT NOT NULL,
    judge_id INT NOT NULL,
    courtroom_id INT NOT NULL,

    hearing_datetime DATETIME NOT NULL ,
    hearing_status ENUM(
        'scheduled',
        'completed',
        'postponed',
        'cancelled'
    )DEFAULT 'scheduled',

    hearing_notes TEXT,

    Foreign Key (case_id) REFERENCES CASES(case_id),
    Foreign Key (judge_id) REFERENCES JUDGES(judge_id),
    Foreign Key (courtroom_id) REFERENCES COURTROOM(courtroom_id)
);
CREATE Table if NOT EXISTS DOCUMENTS(
    document_id INT AUTO_INCREMENT PRIMARY KEY,

    case_id INT NOT NULL,
    uploaded_by INT NOT NULL,

    document_name VARCHAR(255) NOT NULL,
    document_type VARCHAR(100),
    file_path VARCHAR(500) NOT NULL,

    uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    Foreign Key (case_id) REFERENCES CASES(case_id),
    Foreign Key (uploaded_by) REFERENCES USERS(user_id) 

);

CREATE Table IF NOT EXISTS COURT_ORDERS(
    order_id INT AUTO_INCREMENT PRIMARY KEY,

    case_id INT NOT NULL ,
    hearing_id INT NOT NULL,
    judge_id INT NOT NULL,

    order_description text NOT null ,
    order_date DATE NOT NULL,

    Foreign Key (case_id) REFERENCES CASES(case_id),
    Foreign Key (hearing_id) REFERENCES HEARINGS(hearing_id),
    Foreign Key (judge_id) REFERENCES JUDGES(judge_id)
);

CREATE Table IF NOT EXISTS CASE_STATUS_HISTORY (
    history_id INT AUTO_INCREMENT PRIMARY KEY,

    case_id INT NOT null ,
    updated_by INT NOT NULL,

    old_status VARCHAR(50),
    new_status VARCHAR(50) NOT NULL,

    changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    Foreign Key (case_id) REFERENCES CASES(case_id),

    Foreign Key (updated_by) REFERENCES USERS(user_id)

);
CREATE Table if NOT exists NOTIFICATIONS (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,

    user_id INT NOT NULL ,
    case_id INT NULL ,

    message TEXT NOT NULL ,

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    is_read BOOLEAN DEFAULT false,
    
    Foreign Key (user_id) REFERENCES USERS(user_id),
    Foreign Key (case_id) REFERENCES CASES(case_id)
);

CREATE TABLE if not EXISTS AUDIT_LOG(
    audit_id INT AUTO_INCREMENT PRIMARY KEY ,

    user_id INT NULL ,

    action VARCHAR(100) NOT NULL ,
    entity_name VARCHAR(100) NOT NULL ,
    record_id INT,

    action_time DATETIME DEFAULT CURRENT_TIMESTAMP,

    Foreign Key (user_id) REFERENCES USERS(user_id)
);


