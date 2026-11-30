-- Solo consulta. Ejecutar en la instancia de PRODUCCION con una cuenta administradora.
SET NOCOUNT ON;
SELECT CONVERT(nvarchar(128),SERVERPROPERTY('ServerName')) AS Servidor,
       CONVERT(nvarchar(128),SERVERPROPERTY('Edition')) AS Edicion,
       SYSDATETIMEOFFSET() AS FechaServidor;
SELECT d.name AS BaseDatos,d.state_desc AS Estado,d.recovery_model_desc AS Recuperacion,
       d.is_read_only AS SoloLectura,d.source_database_id AS SnapshotDe,
       CAST(MAX(f.size)*8.0/1024 AS decimal(18,2)) AS TamanoMB,
       MAX(CASE WHEN b.type='D' THEN b.Ultimo END) AS UltimoFull,
       MAX(CASE WHEN b.type='I' THEN b.Ultimo END) AS UltimoDiferencial,
       MAX(CASE WHEN b.type='L' THEN b.Ultimo END) AS UltimoLog
FROM sys.databases d
LEFT JOIN (SELECT database_id,SUM(CAST(size AS bigint)) AS size FROM sys.master_files GROUP BY database_id) f
 ON f.database_id=d.database_id
LEFT JOIN (SELECT database_name,type,MAX(backup_finish_date) AS Ultimo FROM msdb.dbo.backupset GROUP BY database_name,type) b
 ON b.database_name=d.name
GROUP BY d.name,d.database_id,d.state_desc,d.recovery_model_desc,d.is_read_only,d.source_database_id
ORDER BY d.database_id;
-- Incluye las últimas copias de cada tipo para identificar destinos y otros planes existentes.
WITH Ultimos AS (
 SELECT database_name,type,backup_start_date,backup_finish_date,is_copy_only,backup_set_id,media_set_id,
 ROW_NUMBER()OVER(PARTITION BY database_name,type ORDER BY backup_finish_date DESC,backup_set_id DESC) AS Orden
 FROM msdb.dbo.backupset
)
SELECT b.database_name AS BaseDatos,b.type AS Tipo,b.backup_finish_date AS Terminado,
 b.is_copy_only AS CopyOnly,m.physical_device_name AS Destino
FROM Ultimos b JOIN msdb.dbo.backupmediafamily m ON m.media_set_id=b.media_set_id
WHERE b.Orden=1 ORDER BY b.database_name,b.type;
