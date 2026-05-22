exports.handler = async function (event) {
  const CLIENT_ID = process.env.SPOTIPY_CLIENT_ID;
  const CLIENT_SECRET = process.env.SPOTIPY_CLIENT_SECRET;
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const userId = event.queryStringParameters?.user_id || null;

  if (!CLIENT_ID || !CLIENT_SECRET) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Configuração incompleta' }) };
  }

  try {
    let refreshToken;

    if (userId) {
      const profileResp = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${userId}&select=spotify_refresh_token`, {
        headers: {
          apikey: SUPABASE_SERVICE_ROLE,
          Authorization: `Bearer ${SUPABASE_SERVICE_ROLE}`,
        }
      });

      const profiles = await profileResp.json();
      refreshToken = profiles?.[0]?.spotify_refresh_token;
    }

    if (!refreshToken) {
      return { 
        statusCode: 200, 
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ is_playing: false, error: 'no_token' }) 
      };
    }

    // Refresh access token
    const tokenResp = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64'),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken
      })
    });

    const tokenData = await tokenResp.json();
    const accessToken = tokenData.access_token;

    // Busca o que está tocando
    const playingResp = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
      headers: { 'Authorization': `Bearer ${accessToken}` }
    });

    if (playingResp.status === 204) {
      return {
        statusCode: 200,
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ is_playing: false })
      };
    }

    const data = await playingResp.json();
    const track = data.item;

    const result = track ? {
      is_playing: data.is_playing,
      track_name: track.name,
      artists: track.artists.map(a => a.name),
      album_name: track.album.name,
      album_image: track.album.images[0]?.url,
      track_url: track.external_urls.spotify
    } : { is_playing: false };

    return {
      statusCode: 200,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify(result)
    };

  } catch (err) {
    console.error(err);
    return { 
      statusCode: 200, 
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ is_playing: false }) 
    };
  }
};