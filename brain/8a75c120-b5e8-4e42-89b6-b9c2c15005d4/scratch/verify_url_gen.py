import urllib.parse
import random

# Mocking the AIService logic
def generate_image_url(transcript: str, agent_type: str, agent_content: str = ""):
    style_map = {
        "Freudian": "moody, surreal psychoanalytic style, deep shadows, symbolic, cinematic lighting, 8k",
        "Jungian": "ethereal, archetypal, mythic, highly detailed, cosmic atmosphere, masterpiece, gold accents",
        "BioSocial": "sharp, modern, hyper-realistic, documentary photography, vibrant, clear focus"
    }
    
    style_decorators = style_map.get(agent_type, "cinematic photography, high detail")
    
    clean_transcript = transcript[:200].replace('"', '').replace("'", "")
    image_prompt = f"Dream: {clean_transcript}. Lens: {agent_type}. Aesthetics: {style_decorators}."
    
    print(f"Transcript: {transcript}")
    print(f"Agent Type: {agent_type}")
    print(f"Generated Prompt: {image_prompt}")

    encoded_prompt = urllib.parse.quote(image_prompt)
    seed = random.randint(1, 1000000)
    url = f"https://image.pollinations.ai/prompt/{encoded_prompt}?width=512&height=512&nologo=true&seed={seed}&model=flux"
    print(f"Generated URL: {url}")
    return url

print("--- Testing Freudian ---")
generate_image_url("I was jumping down a waterfall I was cliff diving", "Freudian")

print("\n--- Testing Jungian ---")
generate_image_url("Walking through a forest of clocks", "Jungian")
