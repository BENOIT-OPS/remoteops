#!/usr/bin/env bash
set -e

PROJECT_DIR=/var/www/remoteops

cd $PROJECT_DIR

git pull

cd $PROJECT_DIR/apps/admin-web
npm install
npm run build

cd $PROJECT_DIR/services/api-server
npm install
npm run build

cd $PROJECT_DIR
pm2 start ecosystem.config.js --update-env || pm2 restart remoteops-api
pm2 save

nginx -t
systemctl reload nginx

echo "Deploiement termine"
