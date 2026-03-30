/**
 * CAS 1 — NestJS (remoteops) : actif par défaut.
 *   cwd  → répertoire du service Nest après `npm run build`
 *   script → point d'entrée compilé
 *
 * CAS 2 — Express (racine du dépôt CONNECwise, dossier `backend/`)
 *   ⚠️ Ce dépôt n'a PAS `remoteops/backend` : l'Express est à côté de `remoteops/`.
 *   Exemple VPS si tout le repo est sous /var/www/connecwise :
 *     cwd: "/var/www/connecwise/backend",
 *     script: "src/index.js",
 *   (ou "node" avec argument selon ton lancement : souvent `script: "src/index.js"` + interpreter si besoin)
 *
 * Une seule app PM2 doit servir le port 8040 (Nest OU Express, pas les deux).
 */
module.exports = {
  apps: [
    {
      name: 'remoteops-api',
      cwd: '/var/www/remoteops/services/api-server',
      script: 'dist/main.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 8040,
      },
    },
    // CAS 2 Express — décommente et désactive l'app ci-dessus si tu déploies uniquement backend/
    // {
    //   name: 'connecwise-backend',
    //   cwd: '/var/www/connecwise/backend',
    //   script: 'src/index.js',
    //   interpreter: 'node',
    //   instances: 1,
    //   exec_mode: 'fork',
    //   env: { NODE_ENV: 'production', PORT: 8040 },
    // },
  ],
};
