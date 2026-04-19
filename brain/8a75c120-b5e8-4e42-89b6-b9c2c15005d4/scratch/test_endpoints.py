import httpx
import asyncio

async def check_url(url):
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(url)
            print(f"URL: {url}")
            print(f"Status: {response.status_code}")
            return response.status_code
    except Exception as e:
        print(f"Error checking {url}: {e}")
        return None

async def main():
    prompt = "A beautiful sunset"
    # Current code endpoint
    url1 = f"https://image.pollinations.ai/prompt/{prompt}?width=512&height=512&model=flux"
    await check_url(url1)
    
    # documentation suggested endpoint
    url2 = f"https://gen.pollinations.ai/image/{prompt}?width=512&height=512&model=flux"
    await check_url(url2)
    
    # Try without model on both
    await check_url(f"https://image.pollinations.ai/prompt/{prompt}?width=512&height=512")
    await check_url(f"https://gen.pollinations.ai/image/{prompt}?width=512&height=512")

if __name__ == "__main__":
    asyncio.run(main())
