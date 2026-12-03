#!/bin/bash

# Health check script for the application

APP_URL="${APP_URL:-http://localhost:3000}"
HEALTH_ENDPOINT="${HEALTH_ENDPOINT:-/health}"

# Check application health
check_app() {
  local response
  response=$(curl -s -o /dev/null -w "%{http_code}" "$APP_URL$HEALTH_ENDPOINT" 2>/dev/null)
  if [ "$response" = "200" ]; then
    echo "✓ Application: healthy"
    return 0
  else
    echo "✗ Application: unhealthy (HTTP $response)"
    return 1
  fi
}

# Check Redis
check_redis() {
  if redis-cli ping 2>/dev/null | grep -q "PONG"; then
    echo "✓ Redis: healthy"
    return 0
  else
    echo "✗ Redis: unhealthy"
    return 1
  fi
}

# Check MongoDB
check_mongodb() {
  if mongosh --eval "db.adminCommand('ping')" 2>/dev/null | grep -q "ok"; then
    echo "✓ MongoDB: healthy"
    return 0
  else
    echo "✗ MongoDB: unhealthy"
    return 1
  fi
}

# Check RabbitMQ
check_rabbitmq() {
  if rabbitmq-diagnostics ping 2>/dev/null | grep -q "pong"; then
    echo "✓ RabbitMQ: healthy"
    return 0
  else
    echo "✗ RabbitMQ: unhealthy"
    return 1
  fi
}

# Run all checks
echo "=== Health Check ==="
EXIT_CODE=0

check_app || EXIT_CODE=1
check_redis || EXIT_CODE=1
check_mongodb || EXIT_CODE=1
check_rabbitmq || EXIT_CODE=1

if [ $EXIT_CODE -eq 0 ]; then
  echo "=== All services healthy ==="
else
  echo "=== Some services are unhealthy ==="
fi

exit $EXIT_CODE