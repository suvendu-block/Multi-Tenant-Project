#!/bin/bash

set -e

# Configuration
APP_NAME="typescript-app"
DOCKER_REGISTRY="${DOCKER_REGISTRY:-localhost:5000}"
ENVIRONMENT="${ENVIRONMENT:-production}"
VERSION="${VERSION:-latest}"

echo "=== Deploying $APP_NAME ==="
echo "Environment: $ENVIRONMENT"
echo "Version: $VERSION"
echo "Registry: $DOCKER_REGISTRY"

# Build images
echo "Building Docker images..."
docker build -t "$APP_NAME:$VERSION" -f infra/docker/dockerfile .
docker build -t "$APP_NAME-worker:$VERSION" -f infra/docker/dockerfile.worker .

# Tag for registry
docker tag "$APP_NAME:$VERSION" "$DOCKER_REGISTRY/$APP_NAME:$VERSION"
docker tag "$APP_NAME-worker:$VERSION" "$DOCKER_REGISTRY/$APP_NAME-worker:$VERSION"

# Push to registry
echo "Pushing to registry..."
docker push "$DOCKER_REGISTRY/$APP_NAME:$VERSION"
docker push "$DOCKER_REGISTRY/$APP_NAME-worker:$VERSION"

# Deploy with docker-compose
echo "Deploying with docker-compose..."
docker-compose -f infra/docker/compose.yml up -d

# Health check
echo "Waiting for health check..."
sleep 10
curl -f http://localhost:3000/health || exit 1

echo "=== Deployment complete ==="