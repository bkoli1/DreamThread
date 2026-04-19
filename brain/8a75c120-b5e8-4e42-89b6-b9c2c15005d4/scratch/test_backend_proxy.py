import httpx
import asyncio

async def test_proxy():
    # We'll try to hit the endpoint for an existing dream (e.g. 17)
    # Since the local model isn't pulled yet, it should fall back to the proxy.
    url = "http://localhost:8000/dreams/17/image"
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(url)
            print(f"Status: {response.status_code}")
            print(f"Content-Type: {response.headers.get('content-type')}")
            if response.status_code == 200:
                print("Success! Backend proxying works.")
            else:
                print(f"Failed: {response.text[:200]}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    asyncio.run(test_proxy())
