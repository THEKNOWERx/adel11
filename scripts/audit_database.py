import sys
sys.path.insert(0, "backend")
from app.models import Base

print("=== IN-DEPTH DATABASE AUDIT ===")

# 1. Foreign Key Index Audit
missing_fk_indexes = []
for table_name, table in Base.metadata.tables.items():
    indexed_columns = set()
    for idx in table.indexes:
        for c in idx.columns:
            indexed_columns.add(c.name)
    for c in table.columns:
        if c.primary_key or c.index or c.unique:
            indexed_columns.add(c.name)
            
    for fk in table.foreign_keys:
        col_name = fk.parent.name
        if col_name not in indexed_columns:
            missing_fk_indexes.append((table_name, col_name, fk.target_fullname))

print(f"1. Unindexed Foreign Keys: {len(missing_fk_indexes)}")
for t, c, target in missing_fk_indexes:
    print(f"   [WARN] {t}.{c} -> {target} lacks an index!")

# 2. Status History Check Constraints
history_table = Base.metadata.tables.get("incident_status_history")
history_ck = [ck.name for ck in history_table.constraints if hasattr(ck, "sqltext")]
print(f"2. Incident Status History Check Constraints: {history_ck}")

# 3. Incident destination facility linkage (Cross-organization leakage defense)
incident_table = Base.metadata.tables.get("incidents")
has_destination_facility = "destination_facility_id" in incident_table.columns
print(f"3. Incident has destination_facility_id: {has_destination_facility}")

# 4. Consent uniqueness constraint
consent_table = Base.metadata.tables.get("consent_records")
consent_unique = [idx.name for idx in consent_table.indexes if idx.unique]
print(f"4. Consent Records Unique Constraints: {consent_unique}")

# 5. Spatial indexes on all geometry columns
spatial_missing = []
for table_name, table in Base.metadata.tables.items():
    if "geom" in table.columns:
        geom_indexed = any("geom" in [c.name for c in idx.columns] for idx in table.indexes)
        if not geom_indexed:
            spatial_missing.append(table_name)
print(f"5. Spatial tables missing geom index in models: {spatial_missing}")
