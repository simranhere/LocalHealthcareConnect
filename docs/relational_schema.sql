-- ─────────────────────────────────────────────────────────────
--  Local Healthcare Connect Platform — relational schema (MySQL 8)
--  The same ER diagram mapped to tables. The running app uses
--  MongoDB; this file shows the equivalent relational design.
-- ─────────────────────────────────────────────────────────────
CREATE DATABASE IF NOT EXISTS local_healthcare_connect;
USE local_healthcare_connect;

-- USER (super-type). Composite attributes are flattened; age is derived.
CREATE TABLE user (
  user_id       INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(120) NOT NULL UNIQUE,
  password      VARCHAR(100) NOT NULL,             -- bcrypt hash
  phone         CHAR(10),
  gender        ENUM('Male','Female','Other'),
  dob_day       TINYINT, dob_month TINYINT, dob_year SMALLINT,  -- composite date_of_birth
  street        VARCHAR(150), city VARCHAR(60), state VARCHAR(60), pincode CHAR(6),  -- composite address
  profile_pic   VARCHAR(255),
  role          ENUM('Patient','Doctor','Admin') NOT NULL,      -- ISA discriminator
  status        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- derived attribute: age
CREATE VIEW user_with_age AS
SELECT u.*, TIMESTAMPDIFF(YEAR, MAKEDATE(dob_year, 1) + INTERVAL dob_month-1 MONTH + INTERVAL dob_day-1 DAY, CURDATE()) AS age
FROM user u;

CREATE TABLE city (
  city_id    INT AUTO_INCREMENT PRIMARY KEY,
  city_name  VARCHAR(60) NOT NULL,
  state      VARCHAR(60) NOT NULL,
  UNIQUE (city_name, state)
);

-- CLINIC  —  LOCATED_IN (M:1, total) → city_id NOT NULL
CREATE TABLE clinic (
  clinic_id    INT AUTO_INCREMENT PRIMARY KEY,
  clinic_name  VARCHAR(120) NOT NULL,
  street       VARCHAR(150), city VARCHAR(60), state VARCHAR(60), pincode CHAR(6),
  contact_no   VARCHAR(11) NOT NULL,
  description  TEXT,
  city_id      INT NOT NULL,
  FOREIGN KEY (city_id) REFERENCES city(city_id) ON DELETE RESTRICT
);
CREATE TABLE clinic_email   (clinic_id INT, email   VARCHAR(120), PRIMARY KEY (clinic_id, email),
  FOREIGN KEY (clinic_id) REFERENCES clinic(clinic_id) ON DELETE CASCADE);
CREATE TABLE clinic_service (clinic_id INT, service VARCHAR(80),  PRIMARY KEY (clinic_id, service),
  FOREIGN KEY (clinic_id) REFERENCES clinic(clinic_id) ON DELETE CASCADE);

-- PATIENT (sub-type)
CREATE TABLE patient (
  patient_id        INT AUTO_INCREMENT PRIMARY KEY,
  user_id           INT NOT NULL UNIQUE,
  blood_group       ENUM('A+','A-','B+','B-','AB+','AB-','O+','O-'),
  insurance_details VARCHAR(255),
  FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE CASCADE
);
CREATE TABLE patient_medical_history (patient_id INT, `condition` VARCHAR(100), PRIMARY KEY (patient_id, `condition`),
  FOREIGN KEY (patient_id) REFERENCES patient(patient_id) ON DELETE CASCADE);
CREATE TABLE patient_allergy (patient_id INT, allergy VARCHAR(100), PRIMARY KEY (patient_id, allergy),
  FOREIGN KEY (patient_id) REFERENCES patient(patient_id) ON DELETE CASCADE);
CREATE TABLE patient_emergency_contact (
  patient_id INT, name VARCHAR(100), relation VARCHAR(40), phone CHAR(10),
  PRIMARY KEY (patient_id, phone),
  FOREIGN KEY (patient_id) REFERENCES patient(patient_id) ON DELETE CASCADE);

-- DOCTOR (sub-type) — WORKS_AT (M:1, total) → clinic_id NOT NULL
CREATE TABLE doctor (
  doctor_id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id           INT NOT NULL UNIQUE,
  license_no        VARCHAR(20) UNIQUE,
  years_experience  TINYINT UNSIGNED DEFAULT 0,
  bio               TEXT,
  consultation_fee  DECIMAL(8,2) DEFAULT 0,
  verified          BOOLEAN DEFAULT FALSE,
  clinic_id         INT NOT NULL,
  FOREIGN KEY (user_id)   REFERENCES user(user_id)     ON DELETE CASCADE,
  FOREIGN KEY (clinic_id) REFERENCES clinic(clinic_id) ON DELETE RESTRICT
);
CREATE TABLE doctor_specialization (doctor_id INT, specialization VARCHAR(80), PRIMARY KEY (doctor_id, specialization),
  FOREIGN KEY (doctor_id) REFERENCES doctor(doctor_id) ON DELETE CASCADE);
CREATE TABLE doctor_language (doctor_id INT, language VARCHAR(40), PRIMARY KEY (doctor_id, language),
  FOREIGN KEY (doctor_id) REFERENCES doctor(doctor_id) ON DELETE CASCADE);

-- ADMIN (sub-type)
CREATE TABLE admin (
  admin_id  INT AUTO_INCREMENT PRIMARY KEY,
  user_id   INT NOT NULL UNIQUE,
  role      VARCHAR(40) DEFAULT 'Super Admin',
  FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE CASCADE
);
CREATE TABLE admin_permission (admin_id INT, permission VARCHAR(40), PRIMARY KEY (admin_id, permission),
  FOREIGN KEY (admin_id) REFERENCES admin(admin_id) ON DELETE CASCADE);

-- REVIEW (weak entity) — owner PATIENT (identifying), FOR DOCTOR (M:1)
CREATE TABLE review (
  patient_id  INT NOT NULL,
  review_id   INT NOT NULL,                       -- partial key
  doctor_id   INT NOT NULL,
  rating      TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT NOT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (patient_id, review_id),
  UNIQUE (patient_id, doctor_id),                 -- one review per doctor
  FOREIGN KEY (patient_id) REFERENCES patient(patient_id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id)  REFERENCES doctor(doctor_id)   ON DELETE CASCADE
);
CREATE TABLE review_image (
  patient_id INT, review_id INT, image_url VARCHAR(255),
  PRIMARY KEY (patient_id, review_id, image_url),
  FOREIGN KEY (patient_id, review_id) REFERENCES review(patient_id, review_id) ON DELETE CASCADE);
CREATE TABLE review_helpful (
  patient_id INT, review_id INT, user_id INT,
  PRIMARY KEY (patient_id, review_id, user_id),
  FOREIGN KEY (patient_id, review_id) REFERENCES review(patient_id, review_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE CASCADE);

-- derived attribute: helpful_count
CREATE VIEW review_with_helpful AS
SELECT r.*, (SELECT COUNT(*) FROM review_helpful h WHERE h.patient_id = r.patient_id AND h.review_id = r.review_id) AS helpful_count
FROM review r;
