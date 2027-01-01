export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin')
  const allowed = origin && ['https://luniverscreatifdanais.fr', 'https://www.luniverscreatifdanais.fr', 'http://localhost:5173'].includes(origin) ? origin : 'https://luniverscreatifdanais.fr'
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  }
}
