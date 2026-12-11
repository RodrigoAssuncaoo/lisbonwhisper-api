/**
 * Ponto de entrada HTTP do servidor Lisbon Whisper.
 */
import { env } from './config/env';
import app from './app';

app.listen(env.PORT, () => {
    console.log(`🚀 Lisbon Whisper API a correr em http://localhost:${env.PORT}`);
    console.log(`📊 Dashboard de Admin: http://localhost:${env.PORT}/`);
    console.log(`📚 Documentação Swagger: http://localhost:${env.PORT}/api/docs`);
});
