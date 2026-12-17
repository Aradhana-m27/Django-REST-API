import requests

endpoint = "http://127.0.0.1:8000/api/"

get_response = requests.post(
    endpoint,
    json={"title": "New pen", "content": "Smooth ink", "price": 4.99},
)
print(get_response.json())