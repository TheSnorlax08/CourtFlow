USE court_management;

SELECT 
c.case_number,
c.title,
ct.type_name AS case_type,
co.court_name,
p1.party_name AS petitioner,
p2.party_name AS respondent,
u.full_name AS filed_by,
h.hearing_datetime,
h.hearing_status

from CASES c
JOIN case_type ct
    ON c.case_type_id = ct.case_type_id
JOIN court co
    ON c.court_id = co.court_id
JOIN users u
    ON c.filed_by = u.user_id
LEFT JOIN CASE_PARTIES cp1
    ON c.case_id = cp1.case_id
    AND cp1.party_role = 'petitioner'
LEFT JOIN parties p1
    ON cp1.party_id = p1.party_id
LEFT JOIN case_parties cp2
    ON c.case_id = cp2.case_id
    AND cp2.party_role = 'respondent'
LEFT JOIN parties p2
    ON cp2.party_id = p2.party_id
LEFT JOIN hearings h
    ON c.case_id = h.case_id;