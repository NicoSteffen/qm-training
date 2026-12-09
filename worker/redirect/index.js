// Leitet alle Aufrufe der alten Adresse dauerhaft auf die neue weiter (Pfad bleibt erhalten).
// API-Aufrufe werden nicht weitergeleitet, sondern abgelehnt: Alte, noch offene Tabs sollen nichts mehr
// in die alte Datenbank schreiben, sondern die Studierenden zum Neuladen bringen.
const NEW = 'https://qm-training.cfhmethoden.workers.dev';

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return new Response(JSON.stringify({ error: `Umgezogen: ${NEW}` }), {
        status: 410, headers: { 'Content-Type': 'application/json; charset=utf-8' },
      });
    }
    return Response.redirect(NEW + url.pathname + url.search, 301);
  },
};
