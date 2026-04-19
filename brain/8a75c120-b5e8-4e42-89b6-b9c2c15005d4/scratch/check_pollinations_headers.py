import httpx
import asyncio

async def check_headers(url):
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url)
            print(f"URL: {url}")
            print(f"Status: {response.status_code}")
            # print(f"Headers: {response.headers}")
            # Some APIs return X-Model or similar
            for k, v in response.headers.items():
                if 'model' in k.lower():
                    print(f"{k}: {v}")
            return response.headers
    except Exception as e:
        print(f"Error checking {url}: {e}")
        return None

async def main():
    prompt = "A beautiful dream of a forest"
    url = f"https://image.pollinations.ai/prompt/{prompt}?width=512&height=512"
    await check_headers(url)

if __name__ == "__main__":
    asyncio.run(main())
