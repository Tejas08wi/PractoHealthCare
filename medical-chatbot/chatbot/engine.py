from chatbot.llm import query_llm
from chatbot.prompt import SYSTEM_PROMPT
from chatbot.triage import is_serious
# from chatbot.doctor import recommend_doctor


def build_prompt(history, user_input):
    prompt = SYSTEM_PROMPT + "\n\n"

    for msg in history:
        prompt += f"{msg['role']}: {msg['content']}\n"

    prompt += f"user: {user_input}\nassistant:"
    return prompt


def extract_text(response):
    if isinstance(response, dict) and "error" in response:
        return f"⚠️ {response['error']}"

    return response.get("generated_text", "").strip()


def generate_reply(memory, user_input):

    # Stage 1: Ask basic details FIRST
    if memory.stage == "start":
        memory.stage = "info"
        return "Hi! I’ll help you understand your symptoms.\n\nFirst, please tell me your age, height, and weight."

    # Stage 2: After user gives details
    if memory.stage == "info":
        memory.stage = "symptoms"
        memory.add("user", user_input)
        return "Got it 👍\n\nNow, what problem or symptoms are you experiencing?"

    # Stage 3: Main conversation (LLM takes over)
    memory.add("user", user_input)

    prompt = build_prompt(memory.chat_history, user_input)
    response = query_llm(prompt)
    reply = extract_text(response)

    # Safety
    if is_serious(user_input):
        reply += "\n\n⚠️ This could be serious. Please consult a doctor immediately."

    # Doctor suggestion

    memory.add("assistant", reply)

    return reply