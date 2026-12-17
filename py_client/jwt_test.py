import requests
import getpass

BASE = "http://127.0.0.1:8000/api"

# 1. Obtain access + refresh tokens
r = requests.post(
    f"{BASE}/token/",
    json={"username": "admin", "password": getpass.getpass("Admin password: ")},
)
tokens = r.json()
print("tokens:", tokens)
access = tokens["access"]
refresh = tokens["refresh"]

# 2. Use the access token
headers = {"Authorization": f"Bearer {access}"}
r2 = requests.get(f"{BASE}/products/", headers=headers)
print("products:", r2.status_code)
print(r2.json())

# 3. Verify the access token
r3 = requests.post(f"{BASE}/token/verify/", json={"token": access})
print("verify:", r3.status_code, r3.json())

# 4. Use the refresh token to get a new access token
r4 = requests.post(f"{BASE}/token/refresh/", json={"refresh": refresh})
print("refresh:", r4.status_code, r4.json())