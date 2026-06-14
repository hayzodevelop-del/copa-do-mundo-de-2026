/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { apiRouter } from './server/routes';
import { dbInstance } from './server/database';

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  const HOST = '0.0.0.0';

  // Body parser and CORS allowance setup
  app.use(express.json());

  // Mount API endpoints first
  app.use('/api', apiRouter);

  // Background Automation Engine (Mimicking APScheduler)
  // Runs a virtual tick every 30 minutes to simulate real-time API syncs for matches, rankings and injuries
  // For interactive and feedback visibility, we run structural ticks and seed audit logs
  setInterval(() => {
    try {
      const injuriesList = ['p1', 'p6', 'p11', 'p16', 'p20', 'p24'];
      const rIdx = Math.floor(Math.random() * injuriesList.length);
      const targetId = injuriesList[rIdx];
      const p = dbInstance.players.find(x => x.id === targetId);
      
      if (p) {
        p.injured = !p.injured;
        const state = p.injured ? 'Departamento Médico' : 'Treino Transitório';
        dbInstance.log(`[AUTOMAÇÃO REGULAR] APScheduler realizou varredura periódica de 30m. Status de ${p.name} modificado para: ${state}.`);
      } else {
        dbInstance.log(`[AUTOMAÇÃO REGULAR] Consultando atualizações da API da FIFA em segundo plano... Nenhuma mudança detectada.`);
      }
    } catch (e: any) {
      console.error('Error in background sync scheduler:', e.message);
    }
  }, 1000 * 60 * 30); // 30 mins interval

  // Vite integration based on environment mode
  if (process.env.NODE_ENV !== 'production') {
    console.log('Starting full-stack application in DEVELOPMENT mode...');
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    
    // Wire Vite middlewares
    app.use(vite.middlewares);
  } else {
    console.log('Starting full-stack application in PRODUCTION mode...');
    const distPath = path.join(process.cwd(), 'dist');
    
    // Serve static files
    app.use(express.static(distPath));
    
    // Fallback index.html for SPA router
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server is running successfully on http://${HOST}:${PORT}`);
    dbInstance.log('Servidor Express + Vite escutando tráfego no portal 3000.');
  });
}

startServer();
