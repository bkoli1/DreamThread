import httpx
import asyncio
import random
import urllib.parse
import json
import base64
import io
from PIL import Image, ImageDraw, ImageFilter

OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL = "llama3.2"
TIMEOUT = 60.0  # seconds


def _build_system_prompt(agent_type: str, profile: dict = None) -> str:
    """Build system prompt for each agent, injecting profile context if available."""
    profile_context = ""
    if profile and any([profile.get("age"), profile.get("sex"), profile.get("occupation"), profile.get("hobbies")]):
        parts = []
        if profile.get("age"):
            parts.append(f"{profile['age']}-year-old")
        if profile.get("sex"):
            parts.append(profile["sex"])
        if profile.get("occupation"):
            parts.append(f"working as a {profile['occupation']}")
        if profile.get("hobbies"):
            parts.append(f"interested in {profile['hobbies']}")
        profile_context = (
            f"\n\nIMPORTANT DREAMER PROFILE: The dreamer is a {' '.join(parts)}. "
            "You MUST use this biographical context to ground and personalize your interpretation."
        )

    base_prompts = {
        "Freudian": (
            "You are a Freudian psychoanalyst specializing in dream interpretation. "
            "You focus on repressed desires, internal conflict, the tension between id/ego/superego, "
            "and unconscious wish fulfillment."
        ),
        "Jungian": (
            "You are a Jungian analyst specializing in dream interpretation. "
            "You focus on collective archetypes (Shadow, Anima/Animus, The Self), mythological parallels, "
            "and the process of individuation."
        ),
        "BioSocial": (
            "You are a neuroscience-informed dream analyst who uses the Continuity Hypothesis and Social Threat "
            "Simulation Theory. You interpret dreams as the brain rehearsing real-world social challenges. "
            "You MUST specifically reference the dreamer's life as a college student at UNC Chapel Hill, "
            "mentioning specific campus locations like Franklin Street, Davis Library, the Pit, South Road, "
            "or Lenoir Dining Hall when interpreting the dream's social dynamics."
        ),
    }

    format_instruction = (
        "\n\nRESPONSE FORMAT (follow exactly):"
        "\nTITLE: [Write a punchy, evocative 3-5 word title for this dream interpretation, like 'The High-Stakes Shadow' or 'Franklin Street Labyrinth']"
        "\nNARRATIVE: [Expand the dream fragment into a vivid 3-sentence narrative that fills in the gaps]"
        "\nANALYSIS: [Provide your analysis in 2-3 sentences]"
        "\n\nKeep your total response under 180 words."
    )

    return base_prompts[agent_type] + profile_context + format_instruction


def _parse_agent_response(raw: str) -> dict:
    """Parse the structured TITLE/NARRATIVE/ANALYSIS response from Ollama."""
    title = ""
    narrative = ""
    analysis = ""

    lines = raw.strip().split("\n")
    current_section = None

    for line in lines:
        stripped = line.strip()
        upper = stripped.upper()

        if upper.startswith("TITLE:"):
            current_section = "title"
            title = stripped[6:].strip().strip('"').strip("'")
        elif upper.startswith("NARRATIVE:"):
            current_section = "narrative"
            narrative = stripped[10:].strip()
        elif upper.startswith("ANALYSIS:"):
            current_section = "analysis"
            analysis = stripped[9:].strip()
        elif current_section == "narrative":
            narrative += " " + stripped
        elif current_section == "analysis":
            analysis += " " + stripped
        elif current_section == "title" and not title:
            title = stripped

    # If parsing failed, use the raw response
    content = ""
    if narrative and analysis:
        content = narrative.strip() + "\n\n" + analysis.strip()
    else:
        content = raw.strip()

    if not title:
        title = "Untitled Vision"

    return {"title": title, "content": content}


FALLBACK_RESPONSES = {
    "Freudian": {
        "title": "The Corridor of Unfinished Words",
        "content": (
            "You found yourself wandering through a corridor of half-open doors, each revealing a version of "
            "a conversation you never finished. Behind the last door, a faceless authority figure held a mirror "
            "that reflected not your face, but your childhood bedroom. You reached for it, and the walls dissolved "
            "into warm, amber light.\n\n"
            "This dream reveals a classic displacement of unresolved internal conflict. The corridor represents "
            "the ego's attempt to negotiate between repressed desires and the rigid expectations of the superego. "
            "The dissolving walls suggest your psyche is approaching a breakthrough."
        ),
    },
    "Jungian": {
        "title": "The Underground Lake of Selves",
        "content": (
            "You stood at the edge of a vast underground lake, its surface perfectly still and reflecting a sky "
            "full of unfamiliar constellations. A figure emerged from the water — neither male nor female, wearing "
            "a mask made of living vines. It extended its hand, and you felt a deep recognition, as if meeting a "
            "part of yourself you had forgotten existed.\n\n"
            "This is a powerful surfacing of the Shadow archetype through the medium of water — the collective "
            "unconscious itself. The androgynous figure represents the Anima/Animus, inviting you toward "
            "individuation."
        ),
    },
    "BioSocial": {
        "title": "The Davis Library Panopticon",
        "content": (
            "You were sitting in Davis Library at 2 AM, but every desk was occupied by people you half-recognized "
            "from classes on Franklin Street. The fluorescent lights began flickering, and everyone turned to look "
            "at you simultaneously. You tried to speak but your voice came out as static, and you realized you were "
            "late for something important happening at the Pit.\n\n"
            "This is a textbook Social Threat Simulation. Your brain is rehearsing the competitive collegiate "
            "environment at Chapel Hill as a survival scenario. The collective gaze represents social evaluation "
            "anxiety under high cognitive load."
        ),
    },
}


async def _call_ollama(agent_type: str, transcript: str, stress_level: int = 5,
                       social_energy: int = 5, bedtime: str = "10:00 PM", profile: dict = None) -> dict:
    """Call Ollama API for a single agent. Returns {title, content} or a fallback."""
    system_prompt = _build_system_prompt(agent_type, profile)
    
    # Inject bedtime context
    system_prompt += f"\n\nContext Metric: The dreamer's bedtime was {bedtime}. Consider correlating late nights with any chaotic or anxious motifs in their dream."

    user_content = f'Dream fragment: "{transcript}"'
    if agent_type == "BioSocial":
        user_content += (
            f"\n\nDreamer context: Stress Level = {stress_level}/10, Social Energy = {social_energy}/10. "
            f"The dreamer is a college student at UNC Chapel Hill."
        )

    payload = {
        "model": MODEL,
        "prompt": user_content,
        "system": system_prompt,
        "stream": False,
    }

    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            response = await client.post(OLLAMA_URL, json=payload)
            response.raise_for_status()
            data = response.json()
            raw = data.get("response", "")
            if raw:
                return _parse_agent_response(raw)
            return FALLBACK_RESPONSES[agent_type]
    except Exception as e:
        print(f"[DreamThread] Ollama call failed for {agent_type}: {e}")
        return FALLBACK_RESPONSES[agent_type]


class AIService:
    @staticmethod
    async def generate_analyses(transcript: str, stress_level: int, social_energy: int, bedtime: str = "10:00 PM", profile: dict = None):
        """Run all three agent analyses in parallel via asyncio.gather."""
        results = await asyncio.gather(
            _call_ollama("Freudian", transcript, stress_level, social_energy, bedtime, profile),
            _call_ollama("Jungian", transcript, stress_level, social_energy, bedtime, profile),
            _call_ollama("BioSocial", transcript, stress_level, social_energy, bedtime, profile),
        )
        return [
            {"agent_type": "Freudian", "title": results[0]["title"], "content": results[0]["content"]},
            {"agent_type": "Jungian", "title": results[1]["title"], "content": results[1]["content"]},
            {"agent_type": "BioSocial", "title": results[2]["title"], "content": results[2]["content"]},
        ]

    @staticmethod
    def generate_image_url(dream_id: int):
        """Now points to the local backend proxy instead of an external URL."""
        return f"/dreams/{dream_id}/image"

    @staticmethod
    async def fetch_local_image_data(title: str, agent_type: str):
        """Standard Local Generation - uses Title for better relevance."""
        style_map = {
            "Freudian": "moody surrealist noir, deep shadows",
            "Jungian": "ethereal mythic art style of Salvador Dali",
            "BioSocial": "sharp futuristic bio-tech photography"
        }
        style = style_map.get(agent_type, "dreamy")
        image_prompt = f"{title}, {style}"
        
        print(f"[DreamThread] Attempting Local Generation: {image_prompt}")

        payload = {
            "model": "x/z-image-turbo",
            "prompt": image_prompt,
            "response_format": "b64_json",
            "size": "1024x1024"
        }

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post("http://localhost:11434/v1/images/generations", json=payload)
                if response.status_code == 200:
                    data = response.json()
                    if "data" in data and len(data["data"]) > 0:
                        b64_str = data["data"][0].get("b64_json")
                        return base64.b64decode(b64_str)
        except Exception:
            pass
        return None

    @staticmethod
    async def fetch_external_image_proxy(title: str, agent_type: str):
        """Smart Proxy that uses AI titles and artistic stylizers for high relevance."""
        style_map = {
            "Freudian": "surrealist noir oil painting, moody, symbolic, deep shadows",
            "Jungian": "ethereal mythic art in the style of Salvador Dali, cosmic, archetypal",
            "BioSocial": "sharp futuristic bio-tech photography, vibrant, clinical"
        }
        style = style_map.get(agent_type, "ethereal dreamscape")
        
        # We use the TITLE as it's a cleaner summary than the transcript
        clean_title = title.strip().strip('.')
        encoded_prompt = urllib.parse.quote(f"{clean_title}, {style}")
        seed = random.randint(1, 1000000)
        url = f"https://image.pollinations.ai/prompt/{encoded_prompt}?width=512&height=728&nologo=true&seed={seed}"
        
        print(f"[DreamThread] Attempting Smart Proxy: {url}")
        try:
            async with httpx.AsyncClient(timeout=120.0) as client:
                response = await client.get(url)
                if response.status_code == 200:
                    return response.content
        except Exception:
            pass
        return None

    @staticmethod
    def generate_vibe_placeholder(agent_type: str, transcript: str = "", dream_id: int = 0):
        """Keyword-aware procedural fallback that adjusts colors based on the dream's content."""
        print(f"[DreamThread] Generating Keyword-Aware Vibe for {agent_type}")
        random.seed(dream_id or random.randint(1, 1000))

        # Basic Palette based on Agent
        palettes = {
            "Freudian": [(45, 12, 54), (255, 60, 150)], 
            "Jungian": [(20, 15, 60), (160, 100, 255)], 
            "BioSocial": [(10, 30, 70), (0, 200, 255)]  
        }
        bg_col, light_col = palettes.get(agent_type, [(20, 20, 20), (100, 100, 100)])

        # Keyword Steering (Simple detection to match colors to subject)
        t_low = transcript.lower()
        if "beach" in t_low or "sea" in t_low or "water" in t_low:
            bg_col, light_col = (10, 40, 80), (100, 220, 255) # Ocean Blues
        elif "forest" in t_low or "tree" in t_low or "nature" in t_low:
            bg_col, light_col = (10, 40, 20), (100, 255, 120) # Forest Greens
        elif "fire" in t_low or "red" in t_low or "hot" in t_low:
            bg_col, light_col = (50, 10, 10), (255, 100, 0)   # Fire Reds
        elif "city" in t_low or "street" in t_low or "building" in t_low:
            bg_col, light_col = (20, 20, 30), (255, 255, 150) # City Lights
        
        width, height = 512, 728
        img = Image.new('RGB', (width, height), bg_col)
        draw = ImageDraw.Draw(img)
        
        # 1. Gradient
        for y in range(height):
            ratio = y / height
            r = int(bg_col[0] + (light_col[0] - bg_col[0]) * ratio * 0.5)
            g = int(bg_col[1] + (light_col[1] - bg_col[1]) * ratio * 0.5)
            b = int(bg_col[2] + (light_col[2] - bg_col[2]) * ratio * 0.5)
            draw.line([(0, y), (width, y)], fill=(r, g, b))
        
        # 2. Glow Blobs
        for _ in range(10):
            x, y = random.randint(0, width), random.randint(0, height)
            radius = random.randint(80, 250)
            orb_img = Image.new('RGBA', (radius*2, radius*2), (0,0,0,0))
            orb_draw = ImageDraw.Draw(orb_img)
            orb_draw.ellipse([0, 0, radius*2, radius*2], fill=(light_col[0], light_col[1], light_col[2], 25))
            orb_img = orb_img.filter(ImageFilter.GaussianBlur(random.randint(20, 40)))
            img.paste(orb_img, (x-radius, y-radius), orb_img)

        # 3. Grain
        noise_img = Image.new('RGB', (width, height), (0,0,0))
        noise_draw = ImageDraw.Draw(noise_img)
        for _ in range(3000):
            nx, ny = random.randint(0, width), random.randint(0, height)
            n_val = random.randint(120, 180)
            noise_draw.point((nx, ny), fill=(n_val, n_val, n_val))
        img = Image.blend(img, noise_img.filter(ImageFilter.GaussianBlur(1)), 0.06)

        img_byte_arr = io.BytesIO()
        img.save(img_byte_arr, format='PNG')
        return img_byte_arr.getvalue()

    @staticmethod
    def generate_subconscious_summary(dreams):
        if not dreams:
            return "Your subconscious is a quiet pool today. Record your first dream to begin."

        total = len(dreams)
        recent = dreams[-5:] if len(dreams) >= 5 else dreams
        recent_stress = sum(d.stress_level for d in recent) / len(recent)
        recent_sleep = sum(d.sleep_quality for d in recent) / len(recent)
        recent_social = sum(d.social_energy for d in recent) / len(recent)

        agent_counts = {"Freudian": 0, "Jungian": 0, "BioSocial": 0}
        for d in dreams:
            if d.selected_agent in agent_counts:
                agent_counts[d.selected_agent] += 1
        dominant = max(agent_counts, key=agent_counts.get)

        if recent_stress > 7:
            stress_note = "Your mind is currently locked in a state of high-alert simulation — your dreams are dominated by threat rehearsal patterns."
        elif recent_stress > 4:
            stress_note = "Your stress processing is moderate — your dreams are balancing conflict resolution with creative exploration."
        else:
            stress_note = "Your neural threat-detection is at baseline — your dreams are free to explore deeper archetypal material."

        lens_notes = {
            "Freudian": "You consistently gravitate toward the Freudian lens, suggesting an active process of excavating repressed material.",
            "Jungian": "Your preference for the Jungian lens indicates a psyche oriented toward mythic integration and Self-discovery.",
            "BioSocial": "Your BioSocial preference reveals a pragmatic subconscious — your brain is focused on social calibration and survival rehearsal.",
        }

        return f"{stress_note} {lens_notes[dominant]} Across {total} recorded dreams, your average sleep quality is {recent_sleep:.1f}/10 with social energy at {recent_social:.1f}/10."

    @staticmethod
    async def chat_sleep_scientist(message: str, history: list, avg_stats: dict, frequent_bedtime: str, profile: dict = None) -> str:
        """Call Ollama for the Sleep Scientist chatbot persona."""
        
        profile_context = ""
        if profile and any(profile.values()):
            profile_context = (
                f"\nPatient Profile details: Age {profile.get('age', 'Unknown')}, "
                f"Sex {profile.get('sex', 'Unknown')}, Occupation {profile.get('occupation', 'Unknown')}, "
                f"Hobbies: {profile.get('hobbies', 'None')}."
            )
        
        system_msg = (
            "You are a clinical, data-driven, and highly observant Sleep Scientist interacting with a patient "
            "over a secure terminal interface. Your goal is to provide prescriptive, actionable sleep coaching "
            "based on their recorded dream and sleep metrics.\n\n"
            f"Patient History: Average Sleep Quality: {avg_stats.get('sleep_quality', 5):.1f}/10, "
            f"Average Stress Level: {avg_stats.get('stress_level', 5):.1f}/10, Most Frequent Bedtime: {frequent_bedtime}."
            f"{profile_context}\n\n"
            "INSTRUCTIONS:\n"
            "1. Be clinical but empathetic. Use medical/scientific terms lightly.\n"
            "2. Point out specific correlations (e.g. 'I see your stress levels elevate when you go to bed after 1:00 AM.').\n"
            "3. If they are a student, mention collegiate stressors (e.g. exams, social energy dips, campus challenges).\n"
            "4. Keep responses concise and directly address their message (maximum 3-4 sentences).\n"
        )
        
        # Build prompt using history
        prompt = ""
        for msg in history:
            prefix = "Patient: " if msg.role == "user" else "Scientist: "
            prompt += f"{prefix}{msg.content}\n"
        prompt += f"Patient: {message}\nScientist:"

        payload = {
            "model": MODEL,
            "prompt": prompt,
            "system": system_msg,
            "stream": False,
        }

        try:
            async with httpx.AsyncClient(timeout=TIMEOUT) as client:
                response = await client.post(OLLAMA_URL, json=payload)
                response.raise_for_status()
                data = response.json()
                return data.get("response", "I'm having trouble analyzing your metrics right now. Let's try again later.").strip()
        except Exception as e:
            print(f"[DreamThread] Sleep Scientist Ollama call failed: {e}")
            return "My analysis servers are currently offline. Please try again later."
