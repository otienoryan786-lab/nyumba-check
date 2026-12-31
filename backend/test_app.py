from app import app


def test_record_flow(tmp_path):
    app.config["DATABASE"] = tmp_path / "test.db"
    client = app.test_client()

    assert client.post("/api/records", json={}).status_code == 400

    record = client.post("/api/records", json={"house": "House 4"}).get_json()
    url = f"/api/records/{record['id']}"

    item = {"room": "Kitchen", "name": "Sink", "condition": "Good"}
    assert client.post(url + "/items", json=item).status_code == 201
    assert client.get(url).get_json()["items"][0]["name"] == "Sink"
    assert client.get("/api/records/999").status_code == 404