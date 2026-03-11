-- Delete the duplicate "Lending Facility and Backup Opps" (without "Data") - keep only the one with "Data" suffix
DELETE FROM initiatives 
WHERE tenant_id = 'a4ea8b27-8c50-4c12-bc3d-f5107c93b687' 
AND title = 'Lending Facility and Backup Opps';