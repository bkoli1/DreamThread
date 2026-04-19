import httpx
import asyncio

async def check_url(url):
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(url)
            print(f"URL: {url}")
            print(f"Status: {response.status_code}")
            if response.status_code != 200:
                print(f"Response: {response.text[:200]}")
            return response.status_code
    except Exception as e:
        print(f"Error checking {url}: {e}")
        return None

async def main():
    url = "https://image.pollinations.ai/prompt/Dream%3A%20I%20was%20racing%20with%20boats%20on%20a%20car%20track.%20Lens%3A%20Freudian.%20Aesthetics%3A%20moody%2C%20surreal%20psychoanalytic%20style%2C%20deep%20shadows%2C%20symbolic%2C%20cinematic%20lighting%2C%208k.?width=512&height=512&nologo=true&seed=775498&model=flux&r=0"
    await check_url(url)
    
    # Try removing model=flux
    url_no_model = "https://image.pollinations.ai/prompt/Dream%3A%20I%20was%20racing%20with%20boats%20on%20a%20car%20track.%20Lens%3A%20Freudian.%20Aesthetics%3A%20moody%2C%20surreal%20psychoanalytic%20style%2C%20deep%20shadows%2C%20symbolic%2C%20cinematic%20lighting%2C%208k.?width=512&height=512&nologo=true&seed=775498"
    await check_url(url_no_model)

    # Try model=sana
    url_sana = "https://image.pollinations.ai/prompt/Dream%3A%20I%20was%20racing%20with%20boats%20on%20a%20car%20track.%20Lens%3A%20Freudian.%20Aesthetics%3A%20moody%2C%20surreal%20psychoanalytic%20style%2C%20deep%20shadows%2C%20symbolic%2C%20cinematic%20lighting%2C%208k.?width=512&height=512&nologo=true&seed=775498&model=sana"
    await check_url(url_sana)

if __name__ == "__main__":
    asyncio.run(main())
