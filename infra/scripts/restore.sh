#!/bin/bash

set -e

# Configuration
BACKUP_FILE="${1:-}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
MONGODB_URL="${MONGODB_URL:-mongodb://localhost:27017/typescript}"

if [ -z "$BACKUP_FILE" ]; then
  echo "Usage: $0 <backup_file.tar.gz>"
  echo "Available backups:"
  ls -la "$BACKUP_DIR"/*.tar.gz 2>/dev/null || echo "No backups found"
  exit 1
fi

echo "=== Starting restore from $BACKUP_FILE ==="

# Extract backup
echo "Extracting backup..."
mkdir -p "$BACKUP_DIR/restore"
tar -xzf "$BACKUP_FILE" -C "$BACKUP_DIR/restore"

# Restore MongoDB
echo "Restoring MongoDB..."
mongorestore --uri="$MONGODB_URL" --drop "$BACKUP_DIR/restore/mongodb_"* 2>/dev/null || echo "MongoDB restore failed"

# Restore Redis
echo "Restoring Redis..."
if [ -f "$BACKUP_DIR/restore/redis_"*.rdb ]; then
  cp "$BACKUP_DIR/restore/redis_"*.rdb /var/lib/redis/dump.rdb 2>/dev/null || echo "Redis restore skipped"
fi

# Restore uploads
echo "Restoring uploads..."
if [ -f "$BACKUP_DIR/restore/uploads_"*.tar.gz ]; then
  tar -xzf "$BACKUP_DIR/restore/uploads_"*.tar.gz -C . 2>/dev/null || echo "No uploads to restore"
fi

# Cleanup
rm -rf "$BACKUP_DIR/restore"

echo "=== Restore complete ==="