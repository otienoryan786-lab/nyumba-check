import sqlite3
from pathlib import Path

from flask import Flask, g, jsonify, request  # pyright: ignore[reportMissingImports]

# STAGE 1: Create the app.
app = Flask(__name__)
app.config["DATABASE"] = Path(__file__).parent / "nyumba.db"

SCHEMA = """
CREATE TABLE IF NOT EXISTS records(
    id INTEGER PRIMARY KEY,
    house TEXT NOT NULL,
    move_in_date TEXT
);
CREATE TABLE IF NOT EXISTS items(
    id INTEGER PRIMARY KEY,
    record_id INTEGER NOT NULL REFERENCES records(id),
    room TEXT NOT NULL,
    name TEXT NOT NULL,
    condition TEXT NOT NULL CHECK (condition IN ('Good', 'Worn', 'Damaged'))
);
"""


# STAGE 2: Open and close the database
def get_db():
    if "db" not in g:
        g.db = sqlite3.connect(app.config["DATABASE"])
        g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA foreign_keys = ON")
        g.db.executescript(SCHEMA)
    return g.db


@app.teardown_appcontext
def close_db(error):
    db = g.pop("db", None)
    if db:
        db.close()
        
        
# STAGE 3: helpers
def read_text(data, key):
    value = data.get(key) if isinstance(data, dict) else None
    return value.strip() if isinstance(value, str) else ""

def find_record(record_id):
    query = "SELECT * FROM records WHERE id = ?"
    return get_db().execute(query, (record_id,)).fetchone()


# STAGE 4: Create a record.
@app.post("/api/records")
def create_record():
    data = request.get_json(silent=True)
    house = read_text(data, "house")
    if not house:
        return jsonify(error="house is required"), 400
    
    db = get_db()
    cursor = db.execute(
        "INSERT INTO records(house, move_in_date) VALUES(?, ?)",
        (house, read_text(data, "move_in_date")),
    )
    db.commit()
    return jsonify(id=cursor.lastrowid, house=house), 201


# STAGE 5: Add an item to a record
@app.post("/api/records/<int:record_id>/items")
def add_item(record_id):
    if not find_record(record_id):
        return jsonify(error="record not found"), 404
    
    data = request.get_json(silent=True)
    room = read_text(data, "room")
    name = read_text(data, "name")
    condition = read_text(data, "condition")
    if not room or not name or condition not in ("Good", "Worn", "Damaged"):
        return jsonify(error="room, name and a valid condition required"), 404
    
    db = get_db()
    cursor = db.execute(
        "INSERT INTO items(record_id, room, name, condition) VALUES(?, ?, ?, ?)",
        (record_id, room, name, condition)
    )
    db.commit()
    return jsonify(id=cursor.lastrowid), 201

# STAGE 6: Read a record with its items
@app.get("/api/records/<int:record_id>")
def get_record(record_id):
        record = find_record(record_id)
        if not record:
            return jsonify(error="record not found"), 404
        
        query = "SELECT * FROM items WHERE record_id = ?"
        items = get_db().execute(query, (record_id,)).fetchall()
        return jsonify({**dict(record), "items": [dict(item) for item in items]})

if __name__ == "__main__":
    app.run(debug=True)
