# Nyumba Check back end

Run these inside the `backend` folder.

```bash
python3 -m venv .venv
source .venv/bin/activate      # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m pytest
python app.py
```

The API runs at http://127.0.0.1:5000. Create a record from a second terminal (macOS, Linux or Git Bash):

```bash
curl -X POST http://127.0.0.1:5000/api/records -H "Content-Type: application/json" -d '{"house": "House 4"}'
```

Then open http://127.0.0.1:5000/api/records/1.

**Local use only:** there are no logins yet, so anyone who can reach this API can read and add records. Do not deploy it or enter real tenant data.