USE court_management;

CREATE INDEX idx_case_status
ON cases(STATUS);

CREATE INDEX idx_case_filing_date
ON CASES(filing_date);

CREATE INDEX idx_hearing_datetime
ON HEARINGS(hearing_datetime);

CREATE INDEX idx_hearing_judges
ON HEARINGS(judge_id);

CREATE INDEX idx_party_name
ON PARTIES(party_name);