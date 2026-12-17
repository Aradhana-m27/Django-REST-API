import requests
import getpass

r = requests.post(
    "http://127.0.0.1:8000/api/auth/",
    json={"username": "admin", "password": getpass.getpass("Admin password: ")},
)
print(r.json())
token = r.json()["token"]

headers = {"Authorization": f"Bearer {token}"}
r2 = requests.get("http://127.0.0.1:8000/api/products/", headers=headers)
print(r2.status_code, r2.json())