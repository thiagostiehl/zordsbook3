import os
import requests
from flask import Flask, jsonify, make_response

app = Flask(__name__)

CLIENT_ID = os.getenv("SPOTIPY_CLIENT_ID")
CLIENT_SECRET = os.getenv("SPOTIPY_CLIENT_SECRET")
REFRESH_TOKEN = os.getenv("SPOTIPY_REFRESH_TOKEN")


def get_access_token():
    if not CLIENT_ID or not CLIENT_SECRET or not REFRESH_TOKEN:
        raise RuntimeError("Missing SPOTIPY_CLIENT_ID, SPOTIPY_CLIENT_SECRET, or SPOTIPY_REFRESH_TOKEN")

    token_url = "https://accounts.spotify.com/api/token"
    data = {"grant_type": "refresh_token", "refresh_token": REFRESH_TOKEN}
    # Use HTTP Basic auth with client_id:client_secret
    resp = requests.post(token_url, data=data, auth=(CLIENT_ID, CLIENT_SECRET), timeout=10)
    resp.raise_for_status()
    token_data = resp.json()
    return token_data.get("access_token")


@app.route("/now-playing")
def now_playing():
    try:
        access_token = get_access_token()
    except Exception as e:
        return jsonify({"error": "token_error", "message": str(e)}), 500

    headers = {"Authorization": f"Bearer {access_token}"}
    r = requests.get("https://api.spotify.com/v1/me/player/currently-playing", headers=headers, timeout=10)

    if r.status_code == 204:
        return _cors_json({"is_playing": False})

    if not r.ok:
        return jsonify({"error": "spotify_api_error", "status": r.status_code, "body": r.text}), r.status_code

    data = r.json()
    if not data or not data.get("item"):
        return _cors_json({"is_playing": False})

    track = data["item"]
    artists = [a.get("name") for a in track.get("artists", []) if a.get("name")]
    album = track.get("album", {})

    out = {
        "is_playing": data.get("is_playing", False),
        "progress_ms": data.get("progress_ms"),
        "timestamp": data.get("timestamp"),
        "track_name": track.get("name"),
        "track_id": track.get("id"),
        "artists": artists,
        "album_name": album.get("name"),
        "album_image": (album.get("images") or [{}])[0].get("url"),
        "track_url": track.get("external_urls", {}).get("spotify"),
    }

    return _cors_json(out)


def _cors_json(obj, status=200):
    resp = make_response(jsonify(obj), status)
    resp.headers["Access-Control-Allow-Origin"] = "*"
    resp.headers["Cache-Control"] = "no-store"
    return resp


@app.route("/health")
def health():
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    port = int(os.getenv("PORT", "8000"))
    app.run(host="0.0.0.0", port=port)
