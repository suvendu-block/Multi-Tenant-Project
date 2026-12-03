#!/bin/bash

set -e

# Configuration
BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
MONGODB_URL="${MONGODB_URL:-mongodb://localhost:27017/typescript}"

echo "=== Starting backup ==="

# Create backup directory
mkdir -p "$BACKUP_DIR"

# Backup MongoDB
echo "Backing up MongoDB..."
mongodump --uri="$MONGODB_URL" --out="$BACKUP_DIR/mongodb_$TIMESTAMP"

# Backup Redis
echo "Backing up Redis..."
redis-cli BGSAVE
sleep 5
cp /var/lib/redis/dump.rdb "$BACKUP_DIR/redis_$TIMESTAMP.rdb" 2>/dev/null || echo "Redis backup skipped"

# Backup uploads
echo "Backing up uploads..."
tar -czf "$BACKUP_DIR/uploads_$TIMESTAMP.tar.gz" uploads/ 2>/dev/null || echo "No uploads to backup"

# Create archive
echo "Creating archive..."
tar -czf "$BACKUP_DIR/backup_$TIMESTAMP.tar.gz" -C "$BACKUP_DIR" "mongodb_$TIMESTAMP" "redis_$TIMESTAMP.rdb" "uploads_$TIMESTAMP.tar.gz"

# Cleanup
rm -rf "$BACKUP_DIR/mongodb_$TIMESTAMP" "$BACKUP_DIR/redis_$TIMESTAMP.rdb" "$BACKUP_DIR/uploads_$TIMESTAMP.tar.gz"

echo "=== Backup complete: $BACKUP_DIR/backup_$TIMESTAMP.tar.gz ==="