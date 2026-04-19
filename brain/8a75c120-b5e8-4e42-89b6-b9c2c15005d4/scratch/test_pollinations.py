import httpx
import asyncio

async def check_url(url):
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url)
            print(f"URL: {url}")
            print(f"Status: {response.status_code}")
            if response.status_code != 200:
                print(f"Response: {response.text[:100]}")
            return response.status_code
    except Exception as e:
        print(f"Error checking {url}: {e}")
        return None

async def main():
    prompt = "I was jumping down a waterfall I was cliff diving"
    models = ["turbo", "flux", "unity", "sana", "dreamshaper"]
    
    for model in models:
        url = f"https://image.pollinations.ai/prompt/{prompt}?width=512&height=512&nologo=true&seed=808225&model={model}"
        await check_url(url)
    
    # Try without model
    url_no_model = f"https://image.pollinations.ai/prompt/{prompt}?width=512&height=512&nologo=true&seed=808225"
    await check_url(url_no_model)

if __name__ == "__main__":
    asyncio.run(main())
